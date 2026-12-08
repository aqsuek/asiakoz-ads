// Google Ads Script «Панельге шығын (Search)» — кабинет 917-688-3482 (Азиякоз).
// Әр сағат сайын Search кампанияларының соңғы 90 күндік шығынын ads.asiakoz.com панеліне жібереді
// (Supabase функциясы google-sync → ad_insights_daily, код П01). Кілт Supabase ad_settings.google_sync_key-те.
// Кабинетте: Инструменты → Массовые действия → Скрипты. Расписание: каждый час.

var ENDPOINT = "https://kuovnefojyjxuquidbvn.supabase.co/functions/v1/google-sync?key=" + "PASTE_KEY_HERE";
var DAYS = 90;

function ymd(d) {
  return Utilities.formatDate(d, "Asia/Almaty", "yyyy-MM-dd");
}

function main() {
  var to = new Date();
  var from = new Date(to.getTime() - (DAYS - 1) * 86400000);
  var q =
    "SELECT segments.date, metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions " +
    "FROM campaign WHERE campaign.advertising_channel_type = 'SEARCH' " +
    "AND segments.date BETWEEN '" + ymd(from) + "' AND '" + ymd(to) + "'";
  var byDay = {};
  var it = AdsApp.search(q);
  while (it.hasNext()) {
    var r = it.next();
    var day = r.segments.date;
    var o = byDay[day] || (byDay[day] = { day: day, cost: 0, impressions: 0, clicks: 0, conversions: 0 });
    o.cost += Number(r.metrics.costMicros || 0) / 1e6;
    o.impressions += Number(r.metrics.impressions || 0);
    o.clicks += Number(r.metrics.clicks || 0);
    o.conversions += Number(r.metrics.conversions || 0);
  }
  var rows = Object.keys(byDay).sort().map(function (k) { return byDay[k]; });

  var active = AdsApp.search(
    "SELECT campaign.id FROM campaign WHERE campaign.advertising_channel_type = 'SEARCH' AND campaign.status = 'ENABLED'"
  ).hasNext();

  var res = UrlFetchApp.fetch(ENDPOINT, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ rows: rows, active: active }),
    muteHttpExceptions: true,
  });
  Logger.log("days=" + rows.length + " active=" + active + " → " + res.getResponseCode() + " " + res.getContentText());
}
