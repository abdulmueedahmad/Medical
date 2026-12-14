package com.drsharifentclinic.app;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.widget.*;
import android.view.Gravity;
public class MainActivity extends Activity {
 @Override public void onCreate(Bundle state) {
 super.onCreate(state);
 LinearLayout layout=new LinearLayout(this); layout.setOrientation(1); layout.setGravity(Gravity.CENTER); layout.setPadding(32,48,32,48);
 TextView title=new TextView(this); title.setText("Dr Sharif ENT Clinic"); title.setTextSize(26); layout.addView(title);
 TextView info=new TextView(this); info.setText("Appointments and clinic services"); layout.addView(info);
 Button booking=new Button(this); booking.setText("Book appointment"); booking.setOnClickListener(v->open("/booking")); layout.addView(booking);
 Button website=new Button(this); website.setText("Clinic website"); website.setOnClickListener(v->open("/")); layout.addView(website);
 setContentView(layout);
 }
 private void open(String path){ try { startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.drsharifentclinic.com"+path))); } catch(android.content.ActivityNotFoundException e){ Toast.makeText(this,"No browser available",Toast.LENGTH_LONG).show(); } }
}
