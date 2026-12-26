package de.funkenheer.spiel;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.regex.*;
import java.util.zip.GZIPInputStream;

/** Holt neue Spielversionen aus dem Repo. Ohne Android-Klassen, damit es sich am Rechner prüfen lässt. */
final class Update {
  static final long MAX = 40L << 20;
  final File dir; final String base; final int built;
  Update(File dir, String base, int built) { this.dir = dir; this.base = base; this.built = built; }

  File file(int v) { return new File(dir, "spiel-" + v + ".gz"); }
  private int read(String name) { try { return Integer.parseInt(new String(Files.readAllBytes(new File(dir, name).toPath()), StandardCharsets.UTF_8).trim()); } catch (Exception e) { return 0; } }
  private void write(String name, int v) throws IOException { File t = new File(dir, name + ".neu"); Files.write(t.toPath(), String.valueOf(v).getBytes(StandardCharsets.UTF_8)); Files.move(t.toPath(), new File(dir, name).toPath(), StandardCopyOption.REPLACE_EXISTING); }

  /** Version, die jetzt gespielt wird: die geladene, wenn sie neuer ist als die mitgelieferte */
  int current() { int v = read("aktiv"); return v > built && file(v).isFile() ? v : built; }
  InputStream open() throws IOException { return new GZIPInputStream(new FileInputStream(file(current())), 1 << 16); }
  /** Geladene Version startet nicht: verwerfen und nie wieder laden */
  synchronized void reject(int v) throws IOException { write("kaputt", v); write("aktiv", 0); file(v).delete(); }

  /** Neue Version laden. Rückgabe: Versionsnummer oder 0, wenn es nichts Neues gibt */
  synchronized int fetch() throws Exception {
    String j = new String(get("version.json", 4096), StandardCharsets.UTF_8); int v = Integer.parseInt(find(j, "\"v\"\\s*:\\s*(\\d+)")); String sha = find(j, "\"sha256\"\\s*:\\s*\"([0-9a-f]{64})\"");
    if (v <= current() || v == read("kaputt")) return 0;
    byte[] d = get("spiel-" + v + ".gz", MAX);
    StringBuilder h = new StringBuilder(); for (byte b : MessageDigest.getInstance("SHA-256").digest(d)) h.append(String.format("%02x", b));
    if (!h.toString().equals(sha)) throw new IOException("Prüfsumme falsch");
    File t = new File(dir, "laden.tmp"); Files.write(t.toPath(), d); Files.move(t.toPath(), file(v).toPath(), StandardCopyOption.REPLACE_EXISTING);
    int old = current(); write("aktiv", v);
    File[] all = dir.listFiles(); if (all != null) for (File f : all) if (f.getName().startsWith("spiel-") && !f.equals(file(v)) && !f.equals(file(old))) f.delete();
    return v;
  }
  private static String find(String s, String re) throws IOException { Matcher m = Pattern.compile(re).matcher(s); if (!m.find()) throw new IOException("version.json unlesbar"); return m.group(1); }
  private byte[] get(String name, long max) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(base + name).openConnection(); c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
    try {
      if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
      ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[1 << 16]; int n;
      try (InputStream in = c.getInputStream()) { while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > max) throw new IOException("zu groß"); } }
      return o.toByteArray();
    } finally { c.disconnect(); }
  }
}
