package com.drsharifentclinic.app;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.widget.*;
import android.view.View;
public class MainActivity extends Activity {
 private WebView web; private ProgressBar progress; private LinearLayout error; private String current="https://www.drsharifentclinic.com/";
 private boolean trusted(Uri u){return "https".equals(u.getScheme()) && ("www.drsharifentclinic.com".equalsIgnoreCase(u.getHost()) || "drsharifentclinic.com".equalsIgnoreCase(u.getHost())) && u.getUserInfo()==null && (u.getPort()==-1 || u.getPort()==443);}
 private void go(String path){current="https://www.drsharifentclinic.com"+path; error.setVisibility(View.GONE); web.setVisibility(View.VISIBLE); web.loadUrl(current);}
 private void fail(){progress.setVisibility(View.GONE); web.setVisibility(View.GONE); error.setVisibility(View.VISIBLE);}
 @Override public void onCreate(Bundle state){
 super.onCreate(state);
 LinearLayout root=new LinearLayout(this);root.setOrientation(1);
 progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);root.addView(progress,new LinearLayout.LayoutParams(-1,8));
 web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
 error=new LinearLayout(this);error.setOrientation(1);error.setGravity(17);TextView msg=new TextView(this);msg.setText("Unable to connect securely to the clinic. Check your connection and retry.");error.addView(msg);Button retry=new Button(this);retry.setText("Retry");retry.setOnClickListener(v->{error.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);web.loadUrl(current);});error.addView(retry);root.addView(error,new LinearLayout.LayoutParams(-1,0,1));error.setVisibility(View.GONE);
 LinearLayout nav=new LinearLayout(this);String[] labels={"Home","Services","Booking","Account"};String[] paths={"/","/patient/services/clinical-care","/patient/book-appointment","/patient"};for(int i=0;i<labels.length;i++){final String path=paths[i];Button b=new Button(this);b.setText(labels[i]);b.setAllCaps(false);b.setTextSize(11);nav.addView(b,new LinearLayout.LayoutParams(0,-2,1));b.setOnClickListener(v->go(path));}root.addView(nav);setContentView(root);
 WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSafeBrowsingEnabled(true);s.setSupportMultipleWindows(false);
 WebView.setWebContentsDebuggingEnabled(false);CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
 web.setWebChromeClient(new WebChromeClient(){@Override public void onProgressChanged(WebView v,int n){progress.setProgress(n);progress.setVisibility(n==100?View.GONE:View.VISIBLE);}});
 web.setWebViewClient(new WebViewClient(){
 @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){Uri u=req.getUrl();if(trusted(u)){if(req.isForMainFrame())current=u.toString();return false;}if(req.isForMainFrame() && "https".equals(u.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(android.content.ActivityNotFoundException e){}}return true;}
 @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError e){if(req.isForMainFrame())fail();}
 @Override public void onReceivedSslError(WebView v,SslErrorHandler h,android.net.http.SslError e){h.cancel();fail();}
 });
 go("/");
 }
 @Override public void onBackPressed(){if(web.canGoBack()){error.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);web.goBack();}else super.onBackPressed();}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
