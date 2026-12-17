package art.calcifer.vsevzyala;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import com.yandex.mobile.ads.banner.*;
import com.yandex.mobile.ads.common.*;

final class AdPanel {
 private final MainActivity screen;
 private final FrameLayout host;
 private BannerAdView banner;
 private boolean requested, loaded, visible, destroyed, initializing, initialized, paused=true;
 private volatile boolean available=true;
 AdPanel(MainActivity activity,FrameLayout host){this.screen=activity;this.host=host;}
 boolean available(){return available;}
 void resume(){paused=false;}
 void position(double left,double top,double width,double height,double viewportWidth,boolean show){
  if(destroyed||!available)return;
  visible=show&&!paused&&width>0&&height>0&&viewportWidth>0&&host.getWidth()>0;
  if(!visible){if(banner!=null)banner.setVisibility(View.INVISIBLE);return;}
  double scale=host.getWidth()/viewportWidth;
  int w=(int)Math.floor(width*scale), h=(int)Math.floor(height*scale);
  int x=(int)Math.round(left*scale), y=(int)Math.round(top*scale);
  if(w<=0||h<=0||x<0||y<0||x+w>host.getWidth()+1||y+h>host.getHeight()+1){
   visible=false;if(banner!=null)banner.setVisibility(View.INVISIBLE);return;
  }
  if(!initialized){
   if(initializing)return;
   initializing=true;
   YandexAds.setLocationTracking(false);
   YandexAds.setUserConsent(false);
   YandexAds.initialize(screen.getApplicationContext(),()->screen.runOnUiThread(() -> {if(!destroyed){initialized=true;screen.web.evaluateJavascript("window.bagRefreshAd && window.bagRefreshAd()",null);}}));
   return;
  }
  if(!requested){
   requested=true;
   final float density=host.getResources().getDisplayMetrics().density;
   banner=new BannerAdView(screen);banner.setVisibility(View.INVISIBLE);
   banner.setAdSize(BannerAdSize.inline(screen,(int)Math.floor(w/density),Math.max(1,(int)Math.floor(h/density))));
   banner.setBannerAdEventListener(new BannerAdEventListener(){
    @Override public void onAdLoaded(){if(!destroyed){loaded=true;if(visible)banner.setVisibility(View.VISIBLE);}}
    @Override public void onAdFailedToLoad(AdRequestError error){
     if(destroyed)return;available=false;
     if(banner!=null){host.removeView(banner);banner.destroy();banner=null;}
     screen.web.evaluateJavascript("window.bagCollapseAd && window.bagCollapseAd()",null);
    }
    @Override public void onAdClicked(){}
    @Override public void onImpression(ImpressionData data){}
   });
   host.addView(banner,new FrameLayout.LayoutParams(w,FrameLayout.LayoutParams.WRAP_CONTENT,Gravity.TOP|Gravity.LEFT));
   banner.loadAd(new AdRequest.Builder(BuildConfig.AD_UNIT).build());
  }
  if(banner!=null){
   FrameLayout.LayoutParams lp=(FrameLayout.LayoutParams)banner.getLayoutParams();
   if(lp.width!=w||lp.leftMargin!=x||lp.topMargin!=y){
    lp.width=w;lp.leftMargin=x;lp.topMargin=y;banner.setLayoutParams(lp);
   }
   banner.setVisibility(visible&&loaded?View.VISIBLE:View.INVISIBLE);
  }
 }
 void pause(){paused=true;visible=false;if(banner!=null)banner.setVisibility(View.INVISIBLE);}
 void destroy(){destroyed=true;if(banner!=null){host.removeView(banner);banner.destroy();banner=null;}}
}
