package app.vercel.hamood_day.clock;

import android.app.Activity;
import android.app.TimePickerDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.provider.AlarmClock;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final int GREEN=0xff006d53, INK=0xff193843, MINT=0xffdff2e7;
    private int hour=19, minute=30;
    private LinearLayout layout;
    private Button time;
    private CheckBox daily;

    private int dp(int n) {
        return Math.round(n*getResources().getDisplayMetrics().density);
    }

    private void add(View view, int margin) {
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);
        p.topMargin=dp(margin);
        layout.addView(view,p);
    }

    private void label(String text, int size) {
        TextView v=new TextView(this);
        v.setText(text);
        v.setTextColor(INK);
        v.setTextSize(size);
        v.setGravity(Gravity.CENTER);
        if (size>=22) v.setTypeface(Typeface.DEFAULT_BOLD);
        add(v,14);
    }

    private Button button(String title, int bg, int fg, View.OnClickListener action) {
        Button b=new Button(this);
        GradientDrawable card=new GradientDrawable();
        card.setColor(bg);
        card.setCornerRadius(dp(18));
        b.setBackground(card);
        b.setTextColor(fg);
        b.setTextSize(18);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setText(title);
        b.setPadding(dp(12),dp(13),dp(12),dp(13));
        b.setFilterTouchesWhenObscured(true);
        b.setOnClickListener(action);
        add(b,14);
        return b;
    }

    private void updateTime() {
        time.setText(String.format(Locale.US,"%d:%02d %s",hour%12==0?12:hour%12,minute,hour<12?"ص":"م"));
    }

    private void openClock(boolean create) {
        Intent intent=new Intent(create?AlarmClock.ACTION_SET_ALARM:AlarmClock.ACTION_SHOW_ALARMS);
        if (create) {
            intent.putExtra(AlarmClock.EXTRA_HOUR,hour);
            intent.putExtra(AlarmClock.EXTRA_MINUTES,minute);
            intent.putExtra(AlarmClock.EXTRA_MESSAGE,"موعد نوم حمود");
            intent.putExtra(AlarmClock.EXTRA_SKIP_UI,false);
            if (daily.isChecked()) {
                ArrayList<Integer> days=new ArrayList<>();
                for (int d=Calendar.SUNDAY;d<=Calendar.SATURDAY;d++) days.add(d);
                intent.putIntegerArrayListExtra(AlarmClock.EXTRA_DAYS,days);
            }
        }
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this,"افتح تطبيق الساعة يدويًا واضبط المنبّه على "+time.getText(),Toast.LENGTH_LONG).show();
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        boolean repeat=false;
        Uri uri=getIntent().getData();
        if (state!=null) {
            hour=state.getInt("hour");
            minute=state.getInt("minute");
            repeat=state.getBoolean("daily");
        } else if (Intent.ACTION_VIEW.equals(getIntent().getAction()) && uri!=null
                && "hamoodclock".equals(uri.getScheme()) && "set".equals(uri.getAuthority())) {
            String h=uri.getQueryParameter("hour"), m=uri.getQueryParameter("minute");
            if (h==null || m==null || !h.matches("[01]?[0-9]|2[0-3]") || !m.matches("[0-5]?[0-9]")) {
                finish();
                return;
            }
            hour=Integer.parseInt(h);
            minute=Integer.parseInt(m);
            repeat="1".equals(uri.getQueryParameter("daily"));
        }
        ScrollView page=new ScrollView(this);
        page.setFillViewport(true);
        page.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        page.setBackgroundColor(0xfff8faf5);
        page.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        layout=new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setPadding(dp(24),dp(20),dp(24),dp(32));
        page.addView(layout);
        label("🌙",40);
        label("منبّه نوم حمود",26);
        label("اضغط على الوقت إذا تبي تغيّره",16);
        time=button("",MINT,GREEN,v->new TimePickerDialog(this,(picker,h,m)->{
            hour=h;
            minute=m;
            updateTime();
        },hour,minute,false).show());
        time.setTextSize(38);
        updateTime();
        daily=new CheckBox(this);
        daily.setText("يتكرّر كل يوم");
        daily.setTextColor(INK);
        daily.setTextSize(18);
        daily.setChecked(repeat);
        add(daily,10);
        label("تأكّد من الوقت والتكرار وصوت المنبّه في تطبيق الساعة. إذا تغيّر الجدول، عدّل المنبّه القديم هناك.",16);
        button("ضبط منبّه جديد في الساعة",GREEN,0xffffffff,v->openClock(true));
        button("عرض المنبّهات الموجودة",MINT,GREEN,v->openClock(false));
        setContentView(page);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("hour",hour);
        out.putInt("minute",minute);
        out.putBoolean("daily",daily.isChecked());
    }
}
