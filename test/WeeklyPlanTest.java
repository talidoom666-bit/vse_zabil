package art.calcifer.vsevzyala;
import java.util.Calendar;
import java.util.TimeZone;

public final class WeeklyPlanTest {
 private static long at(TimeZone tz,int month,int day,int hours,int mins) {
  Calendar c=Calendar.getInstance(tz);c.clear();c.set(2026,month-1,day,hours,mins,0);return c.getTimeInMillis();
 }
 private static void is(long actual,long expected) {
  if(actual!=expected)throw new AssertionError("Expected "+expected+", got "+actual);
 }
 public static void main(String[] args) {
  TimeZone m=TimeZone.getTimeZone("Europe/Moscow"), n=TimeZone.getTimeZone("America/New_York");
  WeeklyPlan tueThu=new WeeklyPlan(10,18*60+45);
  is(tueThu.next(at(m,12,15,9,0),m),at(m,12,15,18,45));
  is(tueThu.next(at(m,12,15,18,45),m),at(m,12,17,18,45));
  is(tueThu.next(at(m,12,17,18,46),m),at(m,12,22,18,45));
  is(new WeeklyPlan(64,10*60).next(at(m,12,13,10,0),m),at(m,12,20,10,0));
  is(new WeeklyPlan(127,10*60).next(at(m,12,31,9,0),m),at(m,12,31,10,0));
  is(new WeeklyPlan(64,18*60).next(at(n,3,7,18,0),n),at(n,3,8,18,0));
  is(WeeklyPlan.parse(tueThu.encode()).days,10);
  if(WeeklyPlan.parse("0:5")!=null||WeeklyPlan.parse("127:1440")!=null||WeeklyPlan.parse("")!=null)throw new AssertionError("Bad rule should not parse");
  System.out.println("PASS: native weekly date math, multiple days, week rollover, no duplicate, DST and invalid rules.");
 }
}
