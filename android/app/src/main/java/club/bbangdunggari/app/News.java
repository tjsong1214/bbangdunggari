package club.bbangdunggari.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Person;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/** 결투 신청과 답을 서버에 묻고, 보낸 사람의 캐릭터로 알린다. */
final class News {
    static final String PERMISSION = Manifest.permission.POST_NOTIFICATIONS;
    private static final String SERVER = "https://tvipnuqykhlqhzkijhfo.supabase.co/functions/v1/bbd-news";
    private static final String CHANNEL = "duel", AFTER = "after";

    private News() { }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("bbd", Context.MODE_PRIVATE);
    }

    static boolean allowed(Context c) {
        return c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    /** 다른 스레드에서 부른다. */
    static synchronized void check(Context c) throws IOException, JSONException {
        SharedPreferences prefs = prefs(c);
        String token = prefs.getString("token", "");
        // 알림을 허용하기 전에는 묻지 않는다. 허용한 때부터의 소식을 알린다.
        if (token.isEmpty() || !allowed(c)) return;
        String after = prefs.getString(AFTER, null);
        JSONObject got = new JSONObject(post(token, new JSONObject().put("after", after == null ? JSONObject.NULL : after)));
        if (!token.equals(prefs.getString("token", ""))) return;
        prefs.edit().putString(AFTER, got.getString("after")).apply();
        JSONArray list = got.getJSONArray("news");
        for (int i = 0; i < list.length(); i++) {
            JSONObject n = list.getJSONObject(i);
            show(c, n.getString("key").hashCode(), n.getString("art"), n.getString("nick"), n.getString("title"), n.getString("text"), n.getString("duel"));
        }
    }

    static void show(Context c, int id, String art, String nick, String title, String text, String duel) {
        if (!allowed(c)) return;
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "결투 알림", NotificationManager.IMPORTANCE_HIGH));
        int picture = "d".equals(art) ? R.drawable.face_d : "g".equals(art) ? R.drawable.face_g : R.drawable.face_b;
        // 휴대폰 맨 윗줄은 색을 빼고 모양만 보여주므로 캐릭터의 윤곽을 따로 쓴다.
        int shape = "d".equals(art) ? R.drawable.ic_d : "g".equals(art) ? R.drawable.ic_g : R.drawable.ic_b;
        Bitmap face = BitmapFactory.decodeResource(c.getResources(), picture);
        Icon icon = Icon.createWithAdaptiveBitmap(face);
        Person person = new Person.Builder().setName(nick).setKey(art).setIcon(icon).setImportant(true).build();
        Intent open = new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        // 보낸 사람을 대화 상대로 등록해야 앱 아이콘 자리에 캐릭터가 크게 나온다.
        ShortcutInfo friend = new ShortcutInfo.Builder(c, art).setShortLabel(nick).setIcon(icon).setPerson(person).setLongLived(true).setIntent(open).build();
        try {
            c.getSystemService(ShortcutManager.class).addDynamicShortcuts(Collections.singletonList(friend));
        } catch (IllegalArgumentException | IllegalStateException e) {
            // 등록하지 못해도 알림은 보낸다.
        }
        Notification.MessagingStyle style = new Notification.MessagingStyle(new Person.Builder().setName("나").build())
                .addMessage(title + "\n" + text, System.currentTimeMillis(), person);
        manager.notify(id, new Notification.Builder(c, CHANNEL).setSmallIcon(shape).setColor(0xFFB33C5E)
                .setContentTitle(nick).setContentText(title + " " + text).setStyle(style).setShortcutId(art).setLargeIcon(face)
                .setCategory(Notification.CATEGORY_MESSAGE).setShowWhen(true).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(c, id, new Intent(open).putExtra("duel", duel), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
    }

    private static String post(String token, JSONObject body) throws IOException {
        HttpURLConnection http = (HttpURLConnection) new URL(SERVER).openConnection();
        try {
            http.setConnectTimeout(15000);
            http.setReadTimeout(30000);
            http.setRequestMethod("POST");
            http.setDoOutput(true);
            http.setRequestProperty("content-type", "application/json");
            http.setRequestProperty("x-device-token", token);
            try (OutputStream out = http.getOutputStream()) {
                out.write(body.toString().getBytes(StandardCharsets.UTF_8));
            }
            if (http.getResponseCode() != 200) throw new IOException("server " + http.getResponseCode());
            try (InputStream in = http.getInputStream(); ByteArrayOutputStream all = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                for (int n; (n = in.read(buffer)) > 0; ) all.write(buffer, 0, n);
                return new String(all.toByteArray(), StandardCharsets.UTF_8);
            }
        } finally {
            http.disconnect();
        }
    }
}
