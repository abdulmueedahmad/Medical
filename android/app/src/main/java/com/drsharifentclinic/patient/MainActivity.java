package com.drsharifentclinic.patient;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.view.View;
import android.webkit.*;
import android.widget.*;
import android.view.WindowInsets;

public class MainActivity extends Activity {
 private static final String BASE="https://www.drsharifentclinic.com";
 private WebView web;
 private ProgressBar progress;
 private TextView status;
 private boolean failed;
 private boolean trusted(Uri u){
   return "https".equalsIgnoreCase(u.getScheme()) && "www.drsharifentclinic.com".equalsIgnoreCase(u.getHost()) && (u.getPort()==-1||u.getPort()==443) && u.getUserInfo()==null;
 }
 private void open(String path){failed=false; status.setVisibility(View.GONE);web.loadUrl(BASE+path);}
 private TextView nav(String label,String path){
   TextView b=new TextView(this);b.setText(label);b.setGravity(17);b.setTextColor(Color.WHITE);b.setTextSize(13);b.setMinHeight((int)(52*getResources().getDisplayMetrics().density));b.setOnClickListener(v->open(path));b.setFocusable(true);return b;
 }
 @Override public void onCreate(Bundle state){
   super.onCreate(state);
   LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(Color.WHITE);
   root.setOnApplyWindowInsetsListener((v,insets)->{if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars());v.setPadding(i.left,i.top,i.right,i.bottom);}return insets;});
   TextView header=new TextView(this);header.setText("Dr. Sharif ENT Clinic");header.setTextSize(20);header.setTextColor(Color.WHITE);header.setBackgroundColor(0xff087A75);header.setPadding(20,24,20,24);root.addView(header);
   progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setMax(100);root.addView(progress,new LinearLayout.LayoutParams(-1,8));
   status=new TextView(this);status.setText("Connection unavailable. Tap here to retry.");status.setTextColor(0xff8a3100);status.setPadding(20,20,20,20);status.setVisibility(View.GONE);status.setOnClickListener(v->{failed=false;status.setVisibility(View.GONE);web.reload();});root.addView(status);
   web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
   WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSafeBrowsingEnabled(true);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setGeolocationEnabled(false);s.setSaveFormData(false);
   CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
   WebView.setWebContentsDebuggingEnabled(false);
   web.setWebViewClient(new WebViewClient(){
     @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
       Uri u=req.getUrl();if(trusted(u))return false;
       if(!req.isForMainFrame()||!req.hasGesture())return true;
       String scheme=u.getScheme();
       if("https".equals(scheme)||"tel".equals(scheme)||"mailto".equals(scheme)){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
       return true;
     }
     @Override public void onReceivedSslError(WebView v,SslErrorHandler handler,android.net.http.SslError error){handler.cancel();failed=true;status.setText("Secure connection failed. Tap to retry.");status.setVisibility(View.VISIBLE);}
     @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError error){if(req.isForMainFrame()){failed=true;status.setText("Connection unavailable. Tap here to retry.");status.setVisibility(View.VISIBLE);}}
     @Override public void onPageFinished(WebView v,String url){if(!failed)status.setVisibility(View.GONE);}
   });
   web.setWebChromeClient(new WebChromeClient(){@Override public void onProgressChanged(WebView view,int p){progress.setProgress(p);progress.setVisibility(p==100?View.GONE:View.VISIBLE);}});
   LinearLayout bar=new LinearLayout(this);bar.setBackgroundColor(0xff087A75);String[] labels={"Home","Book","Services","Contact"};String[] paths={"/patient","/patient/book-appointment","/patient/surgeries","/patient/contact-us"};for(int i=0;i<labels.length;i++)bar.addView(nav(labels[i],paths[i]),new LinearLayout.LayoutParams(0,-2,1));root.addView(bar);
   setContentView(root);open("/patient");
 }
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(web!=null){web.stopLoading();web.destroy();}super.onDestroy();}
}
