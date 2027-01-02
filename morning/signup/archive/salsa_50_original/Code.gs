// ===== SETTINGS =====
const SHEET_NAME = "Signups";
// ====================

const ADDRESS = "台北市大安區羅斯福路三段293號8樓";
const MAP_URL = "https://maps.app.goo.gl/q39ifrNYY1W8YBcb8";
const LINE_URL = "https://line.me/ti/p/ZA6Hxa63xF";

// Run this once from the editor: it creates the tab and asks for permissions.
function setup() {
  getSheet_();
  Logger.log("Ready. Emails left today: " + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.website) return reply_({ ok: true, emailSent: false }); // spam bot filled the hidden field

    const s = {
      name: clean_(d.name, 50),
      phone: clean_(d.phone, 30),
      email: clean_(d.email, 120),
      dates: [].concat(d.date).slice(0, 5).map(function (x) { return clean_(x, 10); })
        .filter(function (x, i, all) { return all.indexOf(x) === i; }).sort(),
      source: (Array.isArray(d.source) ? d.source : []).slice(0, 5).map(function (x) { return clean_(x, 20); }).join("、")
    };
    if (!s.name || !s.phone || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s.email) || !validDates_(s.dates)) {
      return reply_({ ok: false, error: "invalid" });
    }

    const sheet = getSheet_();
    const later = s.dates[0] === "later";
    const dateText = later ? "下次通知" : s.dates.join(", ");
    let row;
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      // The leading ' keeps phone numbers' first 0 and stops text running as a formula.
      sheet.appendRow([new Date(), "'" + s.name, "'" + s.phone, "'" + s.email,
        "'" + dateText, "'" + s.source, ""]);
      row = sheet.getLastRow();
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }

    // The signup is already saved, so an email problem must not fail it.
    let emailSent = false;
    try {
      emailStudent_(s, later);
      emailSent = true;
    } catch (err) {
      console.error(err);
    }
    sheet.getRange(row, 7).setValue(emailSent ? "已寄出" : "寄送失敗");

    return reply_({ ok: true, emailSent: emailSent });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: "server" });
  }
}

function emailStudent_(s, later) {
  const mail = { to: s.email, name: "Bailalo 舞蹈教室" };
  if (later) {
    mail.subject = s.name + "您好，下次開課我們會通知您！";
    mail.body = s.name + " 您好：\n\n謝謝您對 Salsa 50+ 樂齡班有興趣！下次新班開課前，我們會以 email 通知您。\n\nBailalo 舞蹈教室";
  } else {
    const days = s.dates.map(function (date) {
      const p = date.split("-").map(Number);
      return { short: p[1] + "月" + p[2] + "日", full: p[0] + "年" + p[1] + "月" + p[2] + "日（星期三）" };
    });
    mail.subject = s.name + "您好，" + days[0].short + " Salsa 課見！"; // first date only
    mail.body = s.name + " 您好：\n\n您已完成報名，期待與您相見！\n\n" +
      "日期：" + days.map(function (x) { return x.full; }).join("、") + "\n" +
      "時間：下午 2:00 – 3:00\n" +
      "地點：Bailalo 舞蹈教室，" + ADDRESS + "（近捷運台電大樓2號出口）\n" +
      "地圖：" + MAP_URL + "\n" +
      "費用：首次體驗 $400/人，兩人同行 $600\n\n" +
      "附上行事曆檔案，點開即可加入您的行事曆。\n\nBailalo 舞蹈教室";
    mail.attachments = [Utilities.newBlob(calendar_(s.dates), "text/calendar", "bailalo-salsa.ics")];
  }
  // Mail apps that cannot show the designed version fall back to mail.body.
  mail.htmlBody = emailHtml_(s, later);
  MailApp.sendEmail(mail);
}

// Email apps ignore stylesheets, so every style is inline.
function emailHtml_(s, later) {
  const button = function (url, text, color) {
    return '<p style="margin:0 0 12px"><a href="' + url + '" style="display:block;padding:15px 12px;border-radius:10px;background:' + color +
      ';color:#ffffff;font-size:19px;font-weight:bold;text-align:center;text-decoration:none">' + text + '</a></p>';
  };
  const row = function (label, value) {
    return '<p style="margin:0 0 14px"><span style="color:#55617a;font-size:16px">' + label + '</span><br><strong>' + value + '</strong></p>';
  };
  const dates = later ? "" : s.dates.map(function (date) {
    const p = date.split("-").map(Number);
    return p[1] + "月" + p[2] + "日（星期三）";
  }).join("<br>");

  return '<div style="background:#e9eef6;padding:20px 10px">' +
    '<div style="max-width:560px;margin:0 auto;padding:28px 22px;background:#ffffff;border-radius:12px;color:#22304a;font-family:Arial,\'PingFang TC\',\'Microsoft JhengHei\',sans-serif;font-size:18px;line-height:1.7">' +
    '<h1 style="margin:0 0 16px;color:#d44300;font-size:30px;line-height:1.3;text-align:center">' + (later ? "謝謝您！" : "謝謝報名！") + '</h1>' +
    '<p style="margin:0 0 6px">' + escapeHtml_(s.name) + ' 您好：</p>' +
    (later
      ? '<p style="margin:0 0 24px">謝謝您對 Salsa 50+ 樂齡班有興趣！下次新班開課前，我們會以 email 通知您。</p>'
      : '<p style="margin:0 0 20px">您已完成報名，期待與您相見！</p>' +
        '<div style="margin:0 0 20px;padding:18px 20px 6px;background:#f1f5fb;border-radius:12px">' +
        row("日期", dates) +
        row("時間", "下午 2:00 – 3:00") +
        row("地點", "Bailalo 舞蹈教室<br>" + ADDRESS + "<br>近捷運台電大樓2號出口") +
        row("費用", "首次體驗 $400/人，兩人同行 $600") +
        '</div>' +
        button(MAP_URL, "在 Google 地圖上查看", "#d44300") +
        '<p style="margin:0 0 24px;color:#55617a;font-size:16px">附上行事曆檔案，點開即可加入您的行事曆。</p>') +
    '<p style="margin:0 0 10px;text-align:center"><strong>有問題？加 LINE 直接問我們！</strong></p>' +
    button(LINE_URL, "加入 LINE 好友", "#067a38") +
    '<p style="margin:20px 0 0;text-align:center;color:#55617a;font-size:16px">Bailalo 舞蹈教室</p>' +
    '</div></div>';
}

function escapeHtml_(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// 14:00-15:00 in Taipei is 06:00-07:00 UTC.
function calendar_(dates) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bailalo//Salsa 50//ZH"];
  dates.forEach(function (date) {
    const day = date.replace(/-/g, "");
    lines.push("BEGIN:VEVENT",
      "UID:" + Utilities.getUuid() + "@bailalo",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""),
      "DTSTART:" + day + "T060000Z", "DTEND:" + day + "T070000Z",
      "SUMMARY:Bailalo Salsa 50+ 樂齡班", "LOCATION:" + ADDRESS,
      "END:VEVENT");
  });
  return lines.concat("END:VCALENDAR", "").join("\r\n");
}

// Either just "later", or one or more class dates.
function validDates_(dates) {
  if (dates.length === 1 && dates[0] === "later") return true;
  return dates.length > 0 && dates.every(validDate_);
}

// A Wednesday class that has not finished yet.
function validDate_(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const day = new Date(date + "T00:00:00Z");
  return !isNaN(day) && day.getUTCDay() === 3 && new Date(date + "T07:00:00Z") > new Date();
}

function clean_(value, max) {
  return String(value == null ? "" : value).replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, max);
}

function getSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(["報名時間", "姓名", "電話", "電子信箱", "上課日期", "如何得知", "確認信"]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function reply_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
