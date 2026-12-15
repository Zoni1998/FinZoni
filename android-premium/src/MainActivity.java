package com.finzoni.premium;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.print.PrintManager;
import android.speech.RecognizerIntent;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://fin-zoni.vercel.app";
    private static final int PICK = 1, SAVE = 2, VOICE = 3;
    private static final int NIGHT = 0xff0b101b;
    private WebView web;
    private FrameLayout frame;
    private LinearLayout cover;
    private TextView status;
    private Button retry;
    private ValueCallback<Uri[]> selection;
    private WebMessagePort channel;
    private String backup;
    private boolean failed, speaking;
    private final ExecutorService disk = Executors.newSingleThreadExecutor();

    private int dp(int px) { return Math.round(px * getResources().getDisplayMetrics().density); }
    private void toast(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }
    private static boolean trusted(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) &&
            "fin-zoni.vercel.app".equals(uri.getEncodedAuthority());
    }
    private boolean active() {
        return !failed && web != null && web.getUrl() != null && trusted(Uri.parse(web.getUrl()));
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(false);
        frame = new FrameLayout(this);
        frame.setBackgroundColor(NIGHT);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bounds = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bounds.left, bounds.top, bounds.right, bounds.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        web = new WebView(this);
        web.setBackgroundColor(NIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        frame.addView(web);
        buildCover();
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setUserAgentString(settings.getUserAgentString()+" FinZoniAndroid/1.0");
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> result,
                    FileChooserParams params) {
                if (!active() || selection != null) return false;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                String[] types = params.getAcceptTypes();
                if (types.length > 0 && types[0].startsWith("image/"))
                    pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/*","application/pdf"});
                selection = result;
                if (!launch(pick,PICK)) { selection=null; result.onReceiveValue(null); }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url=request.getUrl();
                if (trusted(url)) return false;
                if (request.isForMainFrame() && request.hasGesture() && "https".equals(url.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,url).addCategory(Intent.CATEGORY_BROWSABLE)); }
                    catch (ActivityNotFoundException e) { toast("Não foi possível abrir o link."); }
                }
                return true;
            }
            @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
                disconnect();
                failed=false;
                if (!trusted(Uri.parse(url))) { view.stopLoading(); failure(); }
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError error) {
                if (req.isForMainFrame()) failure();
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest req, WebResourceResponse response) {
                if (req.isForMainFrame()) failure();
            }
            @Override public void onPageFinished(WebView view,String url) {
                if (!active() || !trusted(Uri.parse(url)) || channel!=null) return;
                try {
                    String code="(()=>{if(location.origin!=="+JSONObject.quote(ORIGIN)+")return false;"+
                        "if(!window.app || !window.supabase || !document.getElementById('appContainer'))return false;"+
                        "const style=document.createElement('style');style.textContent="+JSONObject.quote(asset("premium.css"))+
                        ";document.head.appendChild(style);"+asset("android.js")+"\nreturn true;})()";
                    web.evaluateJavascript(code, ok -> {
                        if (!active() || channel!=null) return;
                        if (!"true".equals(ok)) { failure(); return; }
                        WebMessagePort[] pair=web.createWebMessageChannel();
                        channel=pair[0];
                        channel.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
                            @Override public void onMessage(WebMessagePort port, WebMessage msg) {
                                if (channel==port && active()) receive(msg.getData());
                            }
                        });
                        web.postWebMessage(new WebMessage("finzoni-ready",new WebMessagePort[]{pair[1]}), Uri.parse(ORIGIN));
                        cover.setVisibility(View.GONE);
                        web.requestFocus();
                    });
                } catch(IOException e) { failure(); }
            }
        });
        start();
    }
    private String asset(String name) throws IOException {
        try (InputStream in=getAssets().open(name); ByteArrayOutputStream bytes=new ByteArrayOutputStream()) {
            byte[] chunk=new byte[4096];
            for(int n;(n=in.read(chunk))!=-1;) bytes.write(chunk,0,n);
            return bytes.toString("UTF-8");
        }
    }
    private void buildCover() {
        cover=new LinearLayout(this);
        cover.setOrientation(LinearLayout.VERTICAL);
        cover.setGravity(Gravity.CENTER);
        cover.setBackgroundColor(NIGHT);
        cover.setPadding(dp(26),dp(24),dp(26),dp(24));
        ImageView mark=new ImageView(this);
        mark.setImageResource(R.mipmap.launcher);
        cover.addView(mark,dp(88),dp(88));
        TextView title=new TextView(this);
        title.setText("FinZoni");
        title.setTextSize(29);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setLetterSpacing(-.04f);
        title.setTextColor(Color.WHITE);
        title.setPadding(0,dp(12),0,dp(5));
        cover.addView(title);
        status=new TextView(this);
        status.setTextSize(15);
        status.setGravity(Gravity.CENTER);
        status.setTextColor(0xffb3c5e8);
        status.setPadding(0,0,0,dp(22));
        cover.addView(status);
        retry=new Button(this);
        retry.setText("Tentar novamente");
        retry.setAllCaps(false);
        retry.setTextColor(Color.WHITE);
        GradientDrawable bg=new GradientDrawable();
        bg.setColor(0xff1749d6);
        bg.setCornerRadius(dp(15));
        retry.setBackground(bg);
        retry.setOnClickListener(v->start());
        cover.addView(retry,dp(218),dp(52));
        frame.addView(cover);
    }
    private void start() {
        failed=false;
        cover.setVisibility(View.VISIBLE);
        status.setText("Abrindo suas finanças…");
        retry.setVisibility(View.GONE);
        web.loadUrl(ORIGIN+"/");
    }
    private void failure() {
        failed=true;
        theme("dark");
        status.setText("Não foi possível abrir o FinZoni. Confira a conexão e tente outra vez.");
        retry.setVisibility(View.VISIBLE);
        cover.setVisibility(View.VISIBLE);
    }
    private void theme(String name) {
        boolean light="light".equals(name);
        int color=light?0xfff4f6fb:"amoled".equals(name)?Color.BLACK:NIGHT;
        frame.setBackgroundColor(color);
        web.setBackgroundColor(color);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        if(Build.VERSION.SDK_INT>=30) {
            WindowInsetsController bars=getWindow().getInsetsController();
            int flags=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if(bars!=null) bars.setSystemBarsAppearance(light?flags:0,flags);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(light?
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR:0);
        }
    }
    private boolean launch(Intent intent,int code) {
        try { startActivityForResult(intent,code); return true; }
        catch(ActivityNotFoundException e){toast("Nenhum aplicativo disponível para essa ação.");return false;}
    }
    private void receive(String data) {
        if(data==null) return;
        if(data.startsWith("theme:")) {theme(data.substring(6));return;}
        if(!hasWindowFocus()) return;
        if(data.startsWith("save:") && backup==null) {
            if(data.length()>24000000) { toast("Arquivo grande. Exporte pelo navegador."); return; }
            backup=data.substring(5);
            Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,"FinZoni-backup.json");
            if(!launch(intent,SAVE)) backup=null;
        } else if ("voice".equals(data) && !speaking) {
            speaking=launch(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE,"pt-BR")
                .putExtra(RecognizerIntent.EXTRA_PROMPT,"Fale com a Zoni"),VOICE);
        } else if("print".equals(data)){
            PrintManager print=(PrintManager)getSystemService(PRINT_SERVICE);
            if(print!=null) print.print("FinZoni",web.createPrintDocumentAdapter("FinZoni"),null);
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        boolean ok=result==RESULT_OK && data!=null && active();
        Uri uri=ok?data.getData():null;
        if(uri!=null && !"content".equals(uri.getScheme())) uri=null;
        if(code==PICK && selection!=null){
            ValueCallback<Uri[]> callback=selection;
            selection=null;
            callback.onReceiveValue(uri==null?null:new Uri[]{uri});
        } else if(code==SAVE){
            String content=backup;
            backup=null;
            if(uri!=null && content!=null) write(uri,content);
        } else if(code==VOICE){
            speaking=false;
            if(!ok || channel==null) return;
            ArrayList<String> words=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if(words!=null && !words.isEmpty()) channel.postMessage(new WebMessage(words.get(0)));
        }
    }
    private void write(Uri target,String content) {
        disk.execute(()->{
            try(OutputStream stream=getContentResolver().openOutputStream(target,"wt")){
                if(stream==null) throw new IOException();
                stream.write(content.getBytes(StandardCharsets.UTF_8));
            } catch(IOException|SecurityException e) {
                runOnUiThread(()->toast("Não foi possível salvar o backup."));
                return;
            }
            runOnUiThread(()->toast("Backup salvo."));
        });
    }
    @Override public void onBackPressed() {
        if(!active()){super.onBackPressed();return;}
        web.evaluateJavascript("window.fzAndroidBack && window.fzAndroidBack()",handled->{
            if(!"true".equals(handled)) moveTaskToBack(true);
        });
    }
    private void disconnect() {
        if(channel!=null) {channel.close();channel=null;}
        if(selection!=null){selection.onReceiveValue(null);selection=null;}
        backup=null;
    }
    @Override protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onResume() {super.onResume(); web.onResume();}
    @Override protected void onDestroy() {
        disconnect();
        disk.shutdown();
        frame.removeView(web);
        web.destroy();
        web=null;
        super.onDestroy();
    }
}
