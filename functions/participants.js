// functions/participants.js
import https from 'https';

// ⚠️ ERSETZE DIESE BEIDEN WERTE MIT DEINEN DATEN
const TELEGRAM_TOKEN = '8994875536:AAFCIMWobz-Osnh0CgutHfxIwALZHCs7DkM';
const MY_CHAT_ID = '8613621189';

async function sendTelegramMessage(text) {
  const message = encodeURIComponent(text);
  const telegramUrl = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage?chat_id=${MY_CHAT_ID}&text=${message}&parse_mode=Markdown`;
  
  return new Promise((resolve) => {
    https.get(telegramUrl, () => resolve(true)).on('error', () => resolve(false));
  });
}

export const handler = async (event) => {
  const method = event.httpMethod;

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  if (method === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (method === 'POST') {
    try {
      const body = JSON.parse(event.body);

      // Eine neue Person hat sich eingetragen
      if (body.action === 'register') {
        const name = body.name.trim();
        await sendTelegramMessage(`📥 *Neue Anmeldung:* \n${name} nimmt am Gewinnspiel teil! 🍀`);
        return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
      }

      // Der Admin hat auf der Webseite einen Gewinner gewürfelt (/random)
      if (body.action === 'winner_picked') {
        const winnerName = body.winnerName;
        await sendTelegramMessage(`🎲 *Zufallsauswahl (/random):* \n\n🏆 Der Gewinner ist: *${winnerName}* 🎉`);
        return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
      }

    } catch (err) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: 'Fehler beim Verarbeiten.' }) };
    }
  }

  return { statusCode: 405, headers, body: 'Method Not Allowed' };
};
