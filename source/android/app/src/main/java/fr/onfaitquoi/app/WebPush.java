package fr.onfaitquoi.app;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;

/** Envoie un push « vide » (sans contenu) signé VAPID vers un abonnement Web Push (iPhone).
 *  Le service worker de l'iPhone va ensuite lire le canal de l'équipe pour savoir quoi afficher. */
public final class WebPush {
  static final String PUB = "BIeJUE_M9dhy1ArePw_gJk6pcEESboquagkREpMXuqr4Pa0Dr-6c-Z7o5A9ZuowPkOw5TkMDY6bnMq66F6Y_mS4";
  static final String PK8 = "MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgUOxgbG2Hb4t5it7e/X+yf9UhmhKvZbE2h1ebJCKmKSChRANCAASHiVBPzPXYctQK3j8P4CZOqXBBEm6KrmoJERKTF7qq+D2tA6/unPme6OQPWbqMD5DsOU5DA2Om5zKuuhemP5ku";

  static String b64(byte[] b) { return Base64.getUrlEncoder().withoutPadding().encodeToString(b); }

  static String jwt(String aud) throws Exception {
    String h = b64("{\"typ\":\"JWT\",\"alg\":\"ES256\"}".getBytes(StandardCharsets.UTF_8));
    long exp = System.currentTimeMillis() / 1000 + 12 * 3600;
    String c = b64(("{\"aud\":\"" + aud + "\",\"exp\":" + exp + ",\"sub\":\"https://onfaitquoi.netlify.app\"}").getBytes(StandardCharsets.UTF_8));
    String si = h + "." + c;
    PrivateKey pk = KeyFactory.getInstance("EC").generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(PK8)));
    Signature s = Signature.getInstance("SHA256withECDSA");
    s.initSign(pk);
    s.update(si.getBytes(StandardCharsets.UTF_8));
    return si + "." + b64(derToRaw(s.sign()));
  }

  static byte[] derToRaw(byte[] der) {
    int i = 2;
    if ((der[1] & 0x80) != 0) i = 2 + (der[1] & 0x7f);
    byte[] out = new byte[64];
    for (int k = 0; k < 2; k++) {
      i++; // 0x02
      int len = der[i++] & 0xff;
      int start = i, n = len;
      while (n > 32 && der[start] == 0) { start++; n--; }
      System.arraycopy(der, start, out, k * 32 + (32 - n), n);
      i += len;
    }
    return out;
  }

  /** Renvoie le code HTTP (201 = reçu). */
  static int send(String endpoint) {
    HttpURLConnection c = null;
    try {
      URL u = new URL(endpoint);
      String aud = u.getProtocol() + "://" + u.getHost() + (u.getPort() > 0 ? ":" + u.getPort() : "");
      c = (HttpURLConnection) u.openConnection();
      c.setConnectTimeout(8000); c.setReadTimeout(8000);
      c.setRequestMethod("POST");
      c.setRequestProperty("TTL", "43200");
      c.setRequestProperty("Urgency", "high");
      c.setRequestProperty("Authorization", "vapid t=" + jwt(aud) + ", k=" + PUB);
      c.setDoOutput(true);
      c.setFixedLengthStreamingMode(0);
      OutputStream o = c.getOutputStream(); o.close();
      return c.getResponseCode();
    } catch (Exception e) {
      return -1;
    } finally { if (c != null) c.disconnect(); }
  }

}
