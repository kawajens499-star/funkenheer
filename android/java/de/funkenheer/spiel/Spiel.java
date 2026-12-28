package de.funkenheer.spiel;

import android.app.Activity;
import android.graphics.Color;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.zip.GZIPInputStream;

/** Zeigt das Spiel im Vollbild. Die mitgelieferte Fassung läuft ohne Internet, neuere holt sich Update. */
public final class Spiel extends Activity {
  private static final String HOME = "https://funkenheer.invalid/"; // feste Adresse, daran hängt der Spielstand
  private WebView web; private Update up; private final Handler main = new Handler(Looper.getMainLooper()); private volatile int playing; private long checked;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    File dir = new File(getFilesDir(), "version"); dir.mkdirs(); up = new Update(dir, Adresse.BASIS, Adresse.VERSION);
    start();
  }
  private void start() {
    playing = up.current();
    web = new WebView(this); web.setBackgroundColor(Color.BLACK); web.setOverScrollMode(View.OVER_SCROLL_NEVER); setContentView(web); full();
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100);
    web.addJavascriptInterface(new App(), "App");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith(HOME); }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        String u = r.getUrl().toString(); if (u.startsWith("data:") || u.startsWith("blob:") || (!Adresse.FERN.isEmpty() && u.startsWith(Adresse.FERN + "/"))) return null; // ins Netz darf das Spiel nur zum eigenen Speicher
        if (!u.equals(HOME)) return new WebResourceResponse("text/plain", "utf-8", 404, "Nicht da", null, new ByteArrayInputStream(new byte[0]));
        try { return new WebResourceResponse("text/html", "utf-8", playing > Adresse.VERSION ? up.open() : new GZIPInputStream(getAssets().open("spiel.bin"), 1 << 16)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 500, "Fehler", null, new ByteArrayInputStream(new byte[0])); }
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v == web) { ((ViewGroup) v.getParent()).removeView(v); v.destroy(); start(); } return true; }
    });
    web.loadUrl(HOME);
    if (playing > Adresse.VERSION) watch(web, playing, 0);
  }
  /** Vom Spiel aus erreichbar: öffnet das Teilen-Menü des Handys mit einem Text. Mehr kann die Seite nicht */
  private final class App {
    @JavascriptInterface public void neustart() { main.post(Spiel.this::neustart); }
    @JavascriptInterface public void teilen(String text) {
      if (text == null || text.length() > 200000) return;
      main.post(() -> { if (!isDestroyed()) startActivity(android.content.Intent.createChooser(new android.content.Intent(android.content.Intent.ACTION_SEND).setType("text/plain").putExtra(android.content.Intent.EXTRA_TEXT, text), "Spieldaten teilen")); });
    }
  }
  /** Eine geladene Version, die nach 40 Sekunden im Vordergrund nicht bereit ist, wird zurückgenommen */
  private void watch(WebView w, int v, int n) {
    main.postDelayed(() -> { if (w != web || isDestroyed()) return; if (!hasWindowFocus()) { watch(w, v, n); return; }
      w.evaluateJavascript("!!window.ready", r -> { if ("true".equals(r) || w != web) return; if (n < 8) { watch(w, v, n + 1); return; }
        try { up.reject(v); } catch (IOException e) { return; } setContentView(new View(this)); w.destroy(); start(); }); }, 4500);
  }
  private void check() {
    if (SystemClock.elapsedRealtime() - checked < 10 * 60000 && checked > 0) return; checked = SystemClock.elapsedRealtime();
    new Thread(() -> { try { int v = up.fetch(); if (v > 0) main.post(() -> melden(0)); } catch (Exception e) { android.util.Log.i("Funkenheer", "Kein Update: " + e); } }, "update").start();
  }
  /** Sagt dem Spiel, dass eine neue Version bereitliegt. Es zeigt das im Hauptmenü und ruft dann neustart auf. Kennt es das noch nicht, gilt sie ab dem nächsten Start */
  private void melden(int n) {
    if (web == null || isDestroyed()) return; WebView w = web;
    w.evaluateJavascript("window.ready ? (window.App && App.neustart && window.kannNeu ? (window.neuDa = () => App.neustart(), dispatchEvent(new Event('neueversion')), 1) : 2) : 0", r -> {
      if (w != web || isDestroyed() || "1".equals(r)) return;
      if ("2".equals(r) || n >= 20) Toast.makeText(this, "Neue Version geladen. Sie läuft ab dem nächsten Start.", Toast.LENGTH_LONG).show(); else main.postDelayed(() -> melden(n + 1), 3000);
    });
  }
  /** Schließt die laufende Fassung und öffnet die neu geladene */
  private void neustart() {
    if (web == null || isDestroyed() || up.current() <= playing) return;
    WebView w = web; setContentView(new View(this)); w.destroy(); start();
  }
  private void full() {
    if (Build.VERSION.SDK_INT >= 30) { getWindow().setDecorFitsSystemWindows(false); WindowInsetsController c = getWindow().getInsetsController(); if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); } }
    else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) full(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); check(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { WebView w = web; web = null; main.removeCallbacksAndMessages(null); w.destroy(); super.onDestroy(); }
  @SuppressWarnings("deprecation") @Override public void onBackPressed() { web.evaluateJavascript("!!(window.zurueck && window.zurueck())", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
}
