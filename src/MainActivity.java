package art.calcifer.vsevzyala;
import android.app.Activity;
import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.Settings;
import java.util.concurrent.atomic.AtomicReference;
import android.os.Bundle;
import android.graphics.Color;
import android.webkit.*;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.content.res.Configuration;
import android.os.Build;
import org.json.JSONObject;
import android.widget.FrameLayout;
import java.io.*;
import java.nio.charset.StandardCharsets;
public class MainActivity extends Activity {
 WebView web;
 private AdPanel ads;
 private String exportPending;
 private static final int EXPORT_JSON=702, IMPORT_JSON=703, MAX_BACKUP=512*1024;
 private final AtomicReference<String> pendingOpen=new AtomicReference<>("");
 private boolean restored, wasExact;
 private void route(Intent intent){
  if(intent!=null&&ReminderReceiver.OPEN.equals(intent.getAction())){
   String id=intent.getStringExtra(ReminderReceiver.FIELD);
   if(ReminderReceiver.validId(id))pendingOpen.set(id);
   intent.setAction(null);
  }
 }
 @Override protected void onNewIntent(Intent intent){
  super.onNewIntent(intent);setIntent(intent);route(intent);
  if(web!=null)web.evaluateJavascript("window.bagNoticeOpened && window.bagNoticeOpened()",null);
 }
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  route(getIntent());
  applyBars(savedLight());
  web=new WebView(this);
  if(android.os.Build.VERSION.SDK_INT>=26) web.setDefaultFocusHighlightEnabled(false);
  web.setBackgroundColor(savedLight()?Color.rgb(242,248,252):Color.rgb(12,24,34));
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);
  s.setAllowFileAccess(false);
  s.setAllowContentAccess(false);
  s.setBlockNetworkLoads(true);
  web.addJavascriptInterface(new BagStore(),"BagStore");
  web.setWebViewClient(new WebViewClient() {
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){ return true; }
   @Override public boolean shouldOverrideUrlLoading(WebView w,String url){ return true; }
  });
  FrameLayout frame=new FrameLayout(this);
  frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
  ads=new AdPanel(this,frame);
  setContentView(frame);
  web.loadUrl("file:///android_asset/index.html");
 }
 private boolean systemDark(){
  return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
 }
 private boolean savedLight(){
  try{
   String theme=new JSONObject(getSharedPreferences("bag",0).getString("state","")).getJSONObject("settings").optString("theme","dark");
   return "light".equals(theme)||("system".equals(theme)&&!systemDark());
  }catch(Exception e){return false;}
 }
 private void applyBars(boolean light){
  getWindow().setStatusBarColor(light?Color.rgb(242,248,252):Color.rgb(12,24,34));
  getWindow().setNavigationBarColor(light&&Build.VERSION.SDK_INT>=26?Color.rgb(250,253,255):Color.rgb(15,30,44));
  View decor=getWindow().getDecorView();
  int flags=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|(Build.VERSION.SDK_INT>=26?View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR:0);
  decor.setSystemUiVisibility((decor.getSystemUiVisibility() & ~flags)|(light?flags:0));
 }
 @Override protected void onResume(){
  super.onResume();
  if(ads!=null)ads.resume();
  boolean exact=ReminderReceiver.exact(this);
  if(!restored||exact!=wasExact){ReminderReceiver.restore(this,false);restored=true;wasExact=exact;}
  if(web!=null)web.evaluateJavascript("window.bagRefreshTheme && window.bagRefreshTheme(); window.bagRefreshReminders && window.bagRefreshReminders(); window.bagRefreshUnpacking && window.bagRefreshUnpacking(); window.bagRefreshAd && window.bagRefreshAd()",null);
 }
 @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
  super.onRequestPermissionsResult(code,permissions,results);
  if(code==401&&web!=null)web.evaluateJavascript("window.bagRefreshReminders && window.bagRefreshReminders()",null);
 }
 @Override protected void onPause(){if(ads!=null)ads.pause();super.onPause();}
 @Override protected void onDestroy(){if(ads!=null)ads.destroy();super.onDestroy();}
 private void backupResult(String code,String payload){
  String quoted=JSONObject.quote(payload==null?"":payload).replace(" ","\\u2028").replace(" ","\\u2029");
  runOnUiThread(() -> {if(!isDestroyed()&&web!=null)web.evaluateJavascript("window.bagBackupResult && window.bagBackupResult("+JSONObject.quote(code)+","+quoted+")",null);});
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request!=EXPORT_JSON&&request!=IMPORT_JSON)return;
  String export=exportPending;exportPending=null;
  if(result!=RESULT_OK||data==null||data.getData()==null)return;
  final Uri uri=data.getData();
  new Thread(() -> {
   try{
    if(request==EXPORT_JSON){
     if(export==null)throw new IOException();
     try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
      if(out==null)throw new IOException();
      out.write(export.getBytes(StandardCharsets.UTF_8));
     }
     backupResult("export","");
    }else{
     ByteArrayOutputStream buf=new ByteArrayOutputStream();
     try(InputStream in=getContentResolver().openInputStream(uri)){
      if(in==null)throw new IOException();
      byte[] b=new byte[8192];int n;
      while((n=in.read(b))!=-1){if(buf.size()+n>MAX_BACKUP)throw new IOException();buf.write(b,0,n);}
     }
     backupResult("import",new String(buf.toByteArray(),StandardCharsets.UTF_8));
    }
   }catch(IOException|RuntimeException e){backupResult("error","");}
  },"backup-file").start();
 }
 class BagStore {
  @JavascriptInterface public String read(){return getSharedPreferences("bag",0).getString("state","");}
  @JavascriptInterface public boolean write(String value){return getSharedPreferences("bag",0).edit().putString("state",value).commit();}
  @JavascriptInterface public boolean isSystemDark(){return systemDark();}
  @JavascriptInterface public void applyLightBars(boolean light){runOnUiThread(() -> applyBars(light));}
  @JavascriptInterface public String takeReminderList(){return pendingOpen.getAndSet("");}
  @JavascriptInterface public long reminderTime(String id){return ReminderReceiver.get(MainActivity.this,id);}
  @JavascriptInterface public boolean reminderAllowed(){return ReminderReceiver.allowed(MainActivity.this);}
  @JavascriptInterface public boolean reminderExact(){return ReminderReceiver.exact(MainActivity.this);}
  @JavascriptInterface public String reminderRule(String id){return ReminderReceiver.rule(MainActivity.this,id);}
  @JavascriptInterface public boolean saveWeekly(String id,int days,int minutes){return ReminderReceiver.setWeekly(MainActivity.this,id,days,minutes);}
  @JavascriptInterface public boolean saveReminder(String id,long when){return ReminderReceiver.set(MainActivity.this,id,when);}
  @JavascriptInterface public boolean cancelReminder(String id){return ReminderReceiver.cancel(MainActivity.this,id);}
  @JavascriptInterface public void exactAlarmSettings(){runOnUiThread(() -> {
   if(Build.VERSION.SDK_INT>=31&&!ReminderReceiver.exact(MainActivity.this)){
    try{startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));}catch(android.content.ActivityNotFoundException ignored){}
   }
  });}
  @JavascriptInterface public void notificationSettings(){runOnUiThread(() -> {
   if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED
       &&(!getPreferences(0).getBoolean("asked-notifications",false)||shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))){
    getPreferences(0).edit().putBoolean("asked-notifications",true).apply();
    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},401);
   }else if(Build.VERSION.SDK_INT>=26){
    try{startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));}catch(android.content.ActivityNotFoundException ignored){}
   }else startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));
  });}
  @JavascriptInterface public boolean adAvailable(){return ads!=null&&ads.available();}
  @JavascriptInterface public void placeAd(double left,double top,double width,double height,double viewportWidth,boolean show){
   if(ads!=null)runOnUiThread(() -> ads.position(left,top,width,height,viewportWidth,show));
  }
  @JavascriptInterface public void saveBackup(String value){runOnUiThread(() -> {
   if(value==null||value.getBytes(StandardCharsets.UTF_8).length>MAX_BACKUP){backupResult("error","");return;}
   exportPending=value;
   Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,"vse-zabyl-backup.json");
   try{startActivityForResult(i,EXPORT_JSON);}catch(android.content.ActivityNotFoundException e){exportPending=null;backupResult("error","");}
  });}
  @JavascriptInterface public void openBackup(){runOnUiThread(() -> {
   Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
   try{startActivityForResult(i,IMPORT_JSON);}catch(android.content.ActivityNotFoundException e){backupResult("error","");}
  });}
  @JavascriptInterface public void tick(){runOnUiThread(() -> web.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK));}
 }
 @Override public void onBackPressed(){web.evaluateJavascript("window.bagBack && window.bagBack()",value -> {if(!"true".equals(value)) finish();});}
}
