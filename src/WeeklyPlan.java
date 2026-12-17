package art.calcifer.vsevzyala;
import java.util.Calendar;
import java.util.TimeZone;

final class WeeklyPlan {
 final int days, minutes;
 WeeklyPlan(int days,int minutes){
  if(days<1||days>127||minutes<0||minutes>=1440)throw new IllegalArgumentException("Invalid weekly plan");
  this.days=days;this.minutes=minutes;
 }
 String encode(){return days+":"+minutes;}
 static WeeklyPlan parse(String value){
  if(value==null||value.isEmpty())return null;
  try{
   String[] fields=value.split(":");
   if(fields.length!=2)return null;
   return new WeeklyPlan(Integer.parseInt(fields[0]),Integer.parseInt(fields[1]));
  }catch(IllegalArgumentException ex){return null;}
 }
 long next(long after,TimeZone zone){
  Calendar day=Calendar.getInstance(zone);day.setTimeInMillis(after);
  // Step by local calendar dates, never by fixed 24-hour increments.
  day.set(Calendar.HOUR_OF_DAY,12);day.set(Calendar.MINUTE,0);day.set(Calendar.SECOND,0);day.set(Calendar.MILLISECOND,0);
  for(int i=0;i<8;i++,day.add(Calendar.DATE,1)){
   int index=(day.get(Calendar.DAY_OF_WEEK)+5)%7;
   if((days&(1<<index))==0)continue;
   Calendar at=(Calendar)day.clone();at.set(Calendar.HOUR_OF_DAY,minutes/60);at.set(Calendar.MINUTE,minutes%60);
   long ms=at.getTimeInMillis();
   if(ms>after)return ms;
  }
  throw new IllegalStateException("No selected day");
 }
}
