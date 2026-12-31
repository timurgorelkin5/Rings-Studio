package studio.parametric.rings;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import org.json.JSONObject;

public final class Studio extends Activity {
    static { System.loadLibrary("rings"); }
    private static native String run(String job, int fd, boolean stl);
    private static final String ORIGIN="https://studio.invalid/";
    private WebView web;
    private final ExecutorService queue=Executors.newSingleThreadExecutor();
    private ValueCallback<Uri[]> chooser;
    private String job,format,content;
    private static final int EXPORT=41, IMPORT=42;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xff14171c);
        web=new WebView(this);
        root.addView(web);
        setContentView(root);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(a.left,a.top,a.right,a.bottom);
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
        web.setBackgroundColor(0xff14171c);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setTextZoom(100);
        settings.setSupportZoom(false);
        web.addJavascriptInterface(new Files(),"RingsAndroid");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){ return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                Uri u=r.getUrl();
                String path=u.getPath();
                if (u.toString().startsWith(ORIGIN) && path!=null && path.matches("/[a-zA-Z0-9_./-]+") && !path.contains("..")){
                    String mime=path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":"text/html";
                    try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(path.substring(1)));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> reply,FileChooserParams params){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=reply;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),IMPORT);}
                catch(Exception e){chooser.onReceiveValue(null);chooser=null;notice("Нет приложения для выбора файла");}
                return true;
            }
        });
        web.loadUrl(ORIGIN+"index.html");
    }
    private void notice(String text){
        runOnUiThread(()->{if(!isDestroyed())Toast.makeText(this,text,Toast.LENGTH_LONG).show();});
    }
    public final class Files {
        @JavascriptInterface public String check(String data){return run(data,-1,false);}
        @JavascriptInterface public void copy(String code){
            runOnUiThread(()->{
                ((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("OpenSCAD",code));
            });
        }
        @JavascriptInterface public void save(String data,String ext,String text){
            if(!ext.matches("stl|obj|json|scad"))return;
            runOnUiThread(()->{
                if(job!=null)return;
                job=data;format=ext;content=text;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(ext.equals("json")?"application/json":"application/octet-stream")
                    .putExtra(Intent.EXTRA_TITLE,"Rings-Studio."+ext);
                try{startActivityForResult(i,EXPORT);}
                catch(Exception e){job=null;notice("Не удалось открыть окно сохранения");}
            });
        }
    }
    @Override public void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        Uri uri=result==RESULT_OK && data!=null?data.getData():null;
        if(request==IMPORT && chooser!=null){
            chooser.onReceiveValue(uri==null?null:new Uri[]{uri});
            chooser=null;
        }else if(request==EXPORT && job!=null){
            String source=job,ext=format,text=content;
            job=null;content=null;
            if(uri==null)return;
            notice("Экспорт "+ext.toUpperCase()+"…");
            queue.execute(()->{
                try{
                    if(ext.equals("stl")||ext.equals("obj")){
                        try(ParcelFileDescriptor file=getContentResolver().openFileDescriptor(uri,"wt")){
                            if(file==null)throw new IOException();
                            String error=run(source,file.getFd(),ext.equals("stl"));
                            if(!error.isEmpty())throw new IOException(error);
                        }
                    }else{
                        try(OutputStream stream=getContentResolver().openOutputStream(uri,"wt")){
                            if(stream==null)throw new IOException();
                            stream.write(text.getBytes(StandardCharsets.UTF_8));
                        }
                    }
                    notice("Файл сохранён • "+ext.toUpperCase());
                }catch(Exception e){notice("Ошибка сохранения • "+e.getMessage());}
            });
        }
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.ringsBack ? window.ringsBack() : false",v->{if(!"true".equals(v))moveTaskToBack(true);});
    }
    @Override public void onDestroy(){
        if(chooser!=null)chooser.onReceiveValue(null);
        web.destroy();
        queue.shutdown();
        super.onDestroy();
    }
}
