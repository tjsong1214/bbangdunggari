package club.bbangdunggari.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** 앱 화면(웹)을 띄우고, 결투 알림과 업데이트를 맡는다. */
public class MainActivity extends Activity {
    private static final String HOME = "https://tjsong1214.github.io/bbangdunggari/";
    private WebView web;
    private boolean updating;
    private ValueCallback<Uri[]> picking;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.sky));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request.getUrl().toString().startsWith(HOME)) return false;
                if ("https".equals(request.getUrl().getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                    } catch (ActivityNotFoundException e) {
                        // 열 수 있는 앱이 없다.
                    }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picking != null) picking.onReceiveValue(null);
                picking = callback;
                // 고른 사진만 받는다. 사진첩 전체를 보는 권한은 요청하지 않는다.
                Intent pick = Build.VERSION.SDK_INT >= 33
                        ? new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*").putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, 9)
                        : new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    startActivityForResult(pick, 10);
                } catch (ActivityNotFoundException e) {
                    picking = null;
                    return false;
                }
                return true;
            }
        });
        // 이 화면에는 우리 주소만 열리므로 다른 사이트는 이 기능을 부를 수 없다.
        web.addJavascriptInterface(new Bridge(), "BbdApp");
        setContentView(web);
        Updater.listener = text -> toWeb("bbdUpdate", JSONObject.quote(text));
        String duel = state == null ? duel(getIntent()) : "";
        web.loadUrl(HOME + (duel.isEmpty() ? invite(getIntent()) : "#d=" + duel));
    }

    @Override
    protected void onDestroy() {
        Updater.listener = null;
        super.onDestroy();
    }

    private void toWeb(String function, String argument) {
        runOnUiThread(() -> {
            if (!isDestroyed()) web.evaluateJavascript("window." + function + " && window." + function + "(" + argument + ")", null);
        });
    }

    /** 알림을 눌러 들어왔을 때 보여줄 결투 */
    private static String duel(Intent intent) {
        String duel = intent.getStringExtra("duel");
        return duel != null && duel.matches("[0-9a-f-]{36}") ? duel : "";
    }

    private static String invite(Intent intent) {
        Uri uri = intent.getData();
        if (uri == null || !"bbd".equals(uri.getScheme())) return "";
        String code = uri.getQueryParameter("i");
        return code != null && code.matches("[A-Za-z0-9_-]{8,64}") ? "#i=" + code : "";
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String invite = invite(intent), duel = duel(intent);
        if (!invite.isEmpty()) web.loadUrl(HOME + invite);
        else if (!duel.isEmpty()) toWeb("bbdDuel", "'" + duel + "'");
    }

    @Override
    protected void onResume() {
        super.onResume();
        news();
        if (updating) {
            updating = false;
            if (getPackageManager().canRequestPackageInstalls()) update();
            else Updater.tell("설치를 허용하면 업데이트할 수 있어요");
        }
    }

    private void update() {
        if (getPackageManager().canRequestPackageInstalls()) {
            new Thread(() -> Updater.install(getApplicationContext())).start();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle("처음 한 번만 허용해 주세요")
                .setMessage("다음 화면에서 '빵둥가리'의 설치 허용을 켜고 뒤로 돌아오면, 새 앱을 바로 받아요.")
                .setPositiveButton("설정 열기", (d, w) -> {
                    updating = true;
                    startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                })
                .setNegativeButton("나중에", null)
                .show();
    }

    @Override
    public void onBackPressed() {
        // 화면이 먼저 처리한다. 홈에서는 종료할지 묻는다. 화면이 아직 없으면 예전처럼 움직인다.
        web.evaluateJavascript("!!(window.bbdBack && window.bbdBack())", done -> {
            if ("true".equals(done) || isDestroyed()) return;
            if (web.canGoBack()) web.goBack();
            else finish();
        });
    }

    private class Bridge {
        /** 로그인 상태가 바뀌면 화면이 알려준다. 로그아웃하면 확인을 멈춘다. */
        @JavascriptInterface
        public void setToken(String token) {
            String next = token != null && token.matches("[0-9a-f]{64}") ? token : "";
            if (!next.equals(News.prefs(MainActivity.this).getString("token", ""))) News.prefs(MainActivity.this).edit().putString("token", next).remove("after").commit(); // 바로 닫아도 남도록 다 적을 때까지 기다린다
            runOnUiThread(() -> ready(!next.isEmpty()));
        }

        /** 화면 쪽 저장이 사라졌을 때 로그인을 되살릴 값 */
        @JavascriptInterface
        public String token() {
            return News.prefs(MainActivity.this).getString("token", "");
        }

        /** 종료할지 묻는 창에서 종료를 눌렀을 때 */
        @JavascriptInterface
        public void close() {
            runOnUiThread(MainActivity.this::finish);
        }

        @JavascriptInterface
        public int version() {
            return Updater.current(MainActivity.this);
        }

        /** 새 버전이 있으면 화면에 알린다. */
        @JavascriptInterface
        public void checkUpdate() {
            new Thread(() -> {
                try {
                    toWeb("bbdLatest", String.valueOf(Updater.latest()));
                } catch (IOException e) {
                    // 인터넷이 안 되면 다음에 다시 본다.
                }
            }).start();
        }

        @JavascriptInterface
        public void update() {
            runOnUiThread(MainActivity.this::update);
        }

        /** 결투 알림이 어떻게 보이는지 바로 띄워 본다. */
        @JavascriptInterface
        public void tryNotice(String art, String nick, String title, String text) {
            runOnUiThread(() -> {
                if (News.allowed(MainActivity.this)) News.show(MainActivity.this, 1, art, nick, title, text, "");
                else openNotice();
            });
        }

        /** 기록 파일을 휴대폰의 다운로드 폴더에 저장한다. */
        @JavascriptInterface
        public boolean saveFile(String name, String text) {
            if (name == null || text == null || !name.matches("[가-힣A-Za-z0-9._-]{1,80}")) return false;
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, name);
            values.put(MediaStore.Downloads.MIME_TYPE, "application/json");
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) return false;
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                if (out == null) throw new IOException("open");
                out.write(text.getBytes(StandardCharsets.UTF_8));
                return true;
            } catch (IOException e) {
                getContentResolver().delete(uri, null, null);
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != 10 || picking == null) return;
        Uri[] uris = null;
        if (result == RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null) {
                uris = new Uri[clip.getItemCount()];
                for (int i = 0; i < uris.length; i++) uris[i] = clip.getItemAt(i).getUri();
            } else if (data.getData() != null) uris = new Uri[]{data.getData()};
        }
        picking.onReceiveValue(uris);
        picking = null;
    }

    private void ready(boolean on) {
        NewsJob.schedule(this, on);
        if (!on) return;
        if (Build.VERSION.SDK_INT >= 33 && !News.allowed(this) && !News.prefs(this).getBoolean("asked", false)) {
            News.prefs(this).edit().putBoolean("asked", true).apply();
            requestPermissions(new String[]{News.PERMISSION}, 3);
        } else news();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code == 3 && News.allowed(this)) news();
    }

    private void openNotice() {
        new AlertDialog.Builder(this).setTitle("알림이 꺼져 있어요").setMessage("결투 신청을 받으려면 알림을 켜주세요.")
                .setPositiveButton("설정 열기", (d, w) -> startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())))
                .setNegativeButton("나중에", null).show();
    }

    private void news() {
        new Thread(() -> {
            try {
                News.check(getApplicationContext());
            } catch (Exception e) {
                // 다음에 다시 묻는다.
            }
        }).start();
    }
}
