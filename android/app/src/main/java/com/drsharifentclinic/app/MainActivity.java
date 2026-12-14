package com.drsharifentclinic.app;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
public class MainActivity extends Activity {
 private WebView web;
 private boolean trusted(Uri u){return "https".equals(u.getScheme()) && ("www.drsharifentclinic.com".equalsIgnoreCase(u.getHost()) || "drsharifentclinic.com".equalsIgnoreCase(u.getHost())) && u.getUserInfo()==null && (u.getPort()==-1 || u.getPort()==443);}
 @Override public void onCreate(Bundle state){
 super.onCreate(state); web=new WebView(this); setContentView(web);
 WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setSafeBrowsingEnabled(true); s.setSupportMultipleWindows(false);
 WebView.setWebContentsDebuggingEnabled(false); CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
 web.setWebViewClient(new WebViewClient(){
 @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){Uri u=req.getUrl(); if(trusted(u))return false; if(req.isForMainFrame() && "https".equals(u.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(android.content.ActivityNotFoundException e){}} return true;}
 @Override public void onReceivedSslError(WebView v,SslErrorHandler h,android.net.http.SslError e){h.cancel();}
 });
 web.loadUrl("https://www.drsharifentclinic.com/");
 }
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
