package de.funkenheer.spiel;
import java.io.*; import java.net.*; import java.nio.file.*; import java.security.MessageDigest; import java.util.zip.*; import com.sun.net.httpserver.*;
/** Prüft das Nachladen neuer Versionen ohne Handy. Aufruf siehe README */
public class UpdateTest {
  static Path srv; static void put(int v, String text, boolean bad) throws Exception { ByteArrayOutputStream o = new ByteArrayOutputStream(); try (GZIPOutputStream g = new GZIPOutputStream(o)) { g.write(text.getBytes()); } byte[] d = o.toByteArray(); Files.write(srv.resolve("spiel-" + v + ".gz"), d); StringBuilder h = new StringBuilder(); for (byte b : MessageDigest.getInstance("SHA-256").digest(d)) h.append(String.format("%02x", b)); if (bad) h.setCharAt(0, h.charAt(0) == '0' ? '1' : '0'); Files.writeString(srv.resolve("version.json"), "{\"v\":" + v + ",\"sha256\":\"" + h + "\"}\n"); }
  static void is(String n, Object a, Object b) { System.out.println((a.equals(b) ? "ok   " : "FEHLER ") + n + (a.equals(b) ? "" : ": " + a + " statt " + b)); if (!a.equals(b)) System.exit(1); }
  static String err(Update u) { try { return "" + u.fetch(); } catch (Exception e) { return "Fehler"; } }
  public static void main(String[] x) throws Exception {
    srv = Files.createTempDirectory("srv"); File dir = Files.createTempDirectory("dir").toFile(); HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    s.createContext("/", e -> { Path p = srv.resolve(e.getRequestURI().getPath().substring(1)); if (!Files.exists(p)) { e.sendResponseHeaders(404, -1); return; } byte[] d = Files.readAllBytes(p); e.sendResponseHeaders(200, d.length); e.getResponseBody().write(d); e.close(); }); s.start();
    String base = "http://127.0.0.1:" + s.getAddress().getPort() + "/"; Update u = new Update(dir, base, 1);
    is("leeres Repo", err(u), "Fehler"); is("bleibt bei mitgelieferter", u.current(), 1); put(1, "eins", false); is("gleiche Version", u.fetch(), 0);
    put(2, "zwei", false); is("neue Version", u.fetch(), 2); is("aktiv", u.current(), 2); is("Inhalt", new String(u.open().readAllBytes()), "zwei");
    put(3, "drei", true); is("falsche Prüfsumme", err(u), "Fehler"); is("bleibt bei 2", u.current(), 2);
    put(3, "drei", false); is("danach richtig", u.fetch(), 3); put(4, "kaputt", false); is("vier", u.fetch(), 4); is("alte aufgeräumt", u.file(2).exists(), false);
    u.reject(4); is("verworfen", u.current(), 1); is("lädt sie nicht wieder", u.fetch(), 0); put(5, "fünf", false); is("Nachfolger kommt", u.fetch(), 5);
    is("neue APK 6 geht vor", new Update(dir, base, 6).current(), 6); s.stop(0); is("ohne Netz", err(u), "Fehler"); is("spielt weiter", u.current(), 5);
  }
}
