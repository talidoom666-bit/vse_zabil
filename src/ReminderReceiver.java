package art.calcifer.vsevzyala;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import org.json.*;
import java.util.TimeZone;

public class ReminderReceiver extends BroadcastReceiver {
 static final String FIRE="art.calcifer.vsevzyala.REMINDER", OPEN="art.calcifer.vsevzyala.OPEN_LIST", CHANNEL="packing", EXACT_GRANTED="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED";
 static final String FIELD="list";
 static boolean validId(String id){return id!=null&&id.matches("[a-z0-9-]{1,60}");}
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("packing-reminders",Context.MODE_PRIVATE);}
 static AlarmManager alarms(Context c){return c.getSystemService(AlarmManager.class);}
 static boolean exact(Context c){return Build.VERSION.SDK_INT<31||alarms(c).canScheduleExactAlarms();}
 static NotificationManager notifications(Context c){return c.getSystemService(NotificationManager.class);}
 static boolean allowed(Context c){
  NotificationManager n=notifications(c);
  if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return false;
  if(Build.VERSION.SDK_INT>=24&&!n.areNotificationsEnabled())return false;
  if(Build.VERSION.SDK_INT>=26){NotificationChannel channel=n.getNotificationChannel(CHANNEL);if(channel!=null&&channel.getImportance()==NotificationManager.IMPORTANCE_NONE)return false;}
  return true;
 }
 static void makeChannel(Context c){
  if(Build.VERSION.SDK_INT>=26)notifications(c).createNotificationChannel(new NotificationChannel(CHANNEL,"Напоминания о сборах",NotificationManager.IMPORTANCE_DEFAULT));
 }
 static PendingIntent alarm(Context c,String id){
  Intent i=new Intent(c,ReminderReceiver.class).setAction(FIRE).setData(Uri.parse("packing-alarm:"+id)).putExtra(FIELD,id);
  return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 static void arm(Context c,String id,long when){
  PendingIntent p=alarm(c,id);
  AlarmManager am=alarms(c);
  if(exact(c)){
   try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,p);return;}catch(SecurityException ignored){}
  }
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,p);
 }
 static synchronized long get(Context c,String id){return validId(id)?prefs(c).getLong(id,0):0;}
 static String ruleKey(String id){return "weekly."+id;}
 static synchronized String rule(Context c,String id){return validId(id)?prefs(c).getString(ruleKey(id),""):"";}
 static boolean setWeekly(Context c,String id,int days,int mins){
  try{
   WeeklyPlan plan=new WeeklyPlan(days,mins);
   return save(c,id,plan.next(System.currentTimeMillis(),TimeZone.getDefault()),plan.encode());
  }catch(IllegalArgumentException e){return false;}
 }
 static boolean set(Context c,String id,long when){return save(c,id,when,"");}
 static synchronized boolean save(Context c,String id,long when,String weekly){
  long now=System.currentTimeMillis();
  if(!validId(id)||when<=now||when-now>370L*86400000L||!allowed(c))return false;
  long previous=get(c,id);String previousRule=rule(c,id);
  SharedPreferences p=prefs(c);
  SharedPreferences.Editor change=p.edit().putLong(id,when);
  if(weekly.isEmpty())change.remove(ruleKey(id));else change.putString(ruleKey(id),weekly);
  if(!change.commit())return false;
  try{arm(c,id,when);return true;}
  catch(RuntimeException e){
   SharedPreferences.Editor fix=p.edit();
   if(previous>0)fix.putLong(id,previous);else fix.remove(id);
   if(previousRule.isEmpty())fix.remove(ruleKey(id));else fix.putString(ruleKey(id),previousRule);
   fix.commit();
   if(previous>now)try{arm(c,id,previous);}catch(RuntimeException ignored){}
   return false;
  }
 }
 static synchronized boolean cancel(Context c,String id){
  if(!validId(id)||!prefs(c).edit().remove(id).remove(ruleKey(id)).commit())return false;
  alarms(c).cancel(alarm(c,id));
  notifications(c).cancel(id,1);
  return true;
 }
 static synchronized void restore(Context c,boolean boot){restore(c,boot,false);}
 static synchronized void restore(Context c,boolean boot,boolean clockChange){
  long now=System.currentTimeMillis();
  for(String id:prefs(c).getAll().keySet()){
   if(!validId(id))continue;
   long when=get(c,id);
   WeeklyPlan plan=WeeklyPlan.parse(rule(c,id));
   try{
    if(plan!=null&&(boot||clockChange||when<now-86400000L)){
     when=plan.next(now,TimeZone.getDefault());
     prefs(c).edit().putLong(id,when).commit();arm(c,id,when);
    }else if(when>now)arm(c,id,when);
    else if(boot||when<now-86400000L)prefs(c).edit().remove(id).apply();
   }catch(RuntimeException ignored){}
  }
 }
 @Override public void onReceive(Context c,Intent intent){
  String action=intent.getAction();
  if(Intent.ACTION_BOOT_COMPLETED.equals(action)||EXACT_GRANTED.equals(action)){restore(c,Intent.ACTION_BOOT_COMPLETED.equals(action));return;}
  if(Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)){restore(c,false);return;}
  if(Intent.ACTION_TIMEZONE_CHANGED.equals(action)||Intent.ACTION_TIME_CHANGED.equals(action)){restore(c,false,true);return;}
  if(!FIRE.equals(action))return;
  fire(c,intent.getStringExtra(FIELD));
 }
 static synchronized void fire(Context c,String id){
  long when=get(c,id);
  if(when==0||when>System.currentTimeMillis())return;
  WeeklyPlan plan=WeeklyPlan.parse(rule(c,id));
  if(plan==null){prefs(c).edit().remove(id).remove(ruleKey(id)).commit();}
  else{
   try{
    long next=plan.next(System.currentTimeMillis(),TimeZone.getDefault());
    prefs(c).edit().putLong(id,next).commit();arm(c,id,next);
   }catch(RuntimeException ignored){}
  }
  if(!allowed(c))return;
  try{
   JSONObject state=new JSONObject(c.getSharedPreferences("bag",Context.MODE_PRIVATE).getString("state",""));
   JSONArray lists=state.getJSONArray("lists");
   for(int j=0;j<lists.length();j++){
    JSONObject list=lists.getJSONObject(j);
    if(!id.equals(list.optString("id")))continue;
    int left=0;
    JSONArray items=list.getJSONArray("items");
    for(int k=0;k<items.length();k++)if(!items.getJSONObject(k).optBoolean("packed"))left++;
    long unpackAt=list.optLong("unpackAt",0);
    if(left==0&&unpackAt>0&&unpackAt<=System.currentTimeMillis())left=items.length();
    String name=list.optString("name","Список вещей");
    String line=items.length()==0?"Пора выбрать вещи.":left==0?"Сумка собрана. Можно проверить ещё раз.":"Осталось положить: "+left+".";
    Intent open=new Intent(c,MainActivity.class).setAction(OPEN).setData(Uri.parse("packing-list:"+id)).putExtra(FIELD,id)
       .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent tap=PendingIntent.getActivity(c,0,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    makeChannel(c);
    Notification.Builder builder=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,CHANNEL):new Notification.Builder(c);
    builder.setSmallIcon(R.drawable.ic_reminder).setContentTitle("Пора собираться").setContentText(name+" · "+line)
     .setContentIntent(tap).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE);
    if(Build.VERSION.SDK_INT<26)builder.setDefaults(Notification.DEFAULT_SOUND);
    notifications(c).notify(id,1,builder.build());
    return;
   }
  }catch(JSONException|SecurityException ignored){}
 }
}
