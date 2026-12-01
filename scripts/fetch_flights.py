#!/usr/bin/env python3
"""Fetch HKIA flights for yesterday/today/tomorrow (Asia/Hong_Kong).

Covers arrival + departure, passenger + cargo. Writes data.json.
Days are calendar days (00:00-23:59) as returned by the API.

Yesterday is only fetched before 06:00 HKT (to catch post-midnight
landings); after that it is final, so the previous data.json section is
carried over unchanged instead of re-fetching identical data. If the
previous file has no yesterday section, it is fetched anyway (fallback).

Idempotent: rewrites data.json only when the flight data changed; on any
API failure exits non-zero and leaves the existing file untouched.
No third-party dependencies.
"""

import json
import math
import os
import re
import sys
import urllib.request
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

HKT = ZoneInfo("Asia/Hong_Kong")
API_URL = (
    "https://www.hongkongairport.com/flightinfo-rest/rest/flights"
    "?date={date}&lan=tc&cargo={cargo}&arrival={arrival}"
)
TIMEOUT_SECS = 30

ATA_RE = re.compile(r"(?:At gate|Landed)\s+(\d{1,2}:\d{2})")
ATD_RE = re.compile(r"Dep\s+(\d{1,2}:\d{2})")
EST_RE = re.compile(r"Est at\s+(\d{1,2}:\d{2})")
DATE_RE = re.compile(r"\((\d{1,2})/(\d{1,2})/(\d{4})\)")

HKG_LAT, HKG_LON = 22.3080, 113.9185


def _load_coords():
    try:
        p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "airport_coords.json")
        with open(p, encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return {}
AIRPORT_COORDS = _load_coords()

# 實測平均飛行時間對照表（2026-12-01，FR24 最近航班實際平均，空中時間，分鐘；查唔到就用下面距離公式）。
# 固定航點嚟香港時間好穩定，唔使跟班表轉季更新。BKI／OKA／FUK 原值係班表 block 時間，減 30 分鐘滑行轉做空中時間。
AVG_DUR_MIN = {"TPE": 80, "ICN": 220, "BKK": 130, "PVG": 125, "NRT": 295, "KIX": 245, "MNL": 100, "SIN": 210, "PEK": 180, "FUK": 215, "KUL": 215, "KHH": 65, "HND": 270, "SYD": 520, "HGH": 120, "HAN": 85, "SHA": 130, "BKI": 155, "LAX": 925, "LHR": 690, "SGN": 125, "MEL": 520, "DOH": 425, "CTU": 120, "NGO": 225, "DWC": 430, "DEL": 255, "CGK": 260, "YVR": 785, "PKX": 175, "SFO": 895, "RMQ": 80, "DAD": 85, "OKA": 155, "PUS": 220, "JFK": 910, "CKG": 100, "CRK": 100, "CTS": 315, "LUX": 645}

def rough_duration(iata: str) -> str:
    """實測平均飛行時間（對照表有就用佢，否則由大圓距離估算），如 '10h25m'；無座標回 ''。"""
    t = AVG_DUR_MIN.get(iata or "")
    if t:
        h, m = divmod(t, 60)
        return f"{h}h{m:02d}m" if m else f"{h}h"
    c = AIRPORT_COORDS.get(iata or "")
    if not c:
        return ""
    la1, lo1 = math.radians(HKG_LAT), math.radians(HKG_LON)
    la2, lo2 = math.radians(c[0]), math.radians(c[1])
    a = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    km = 12742 * math.asin(math.sqrt(a))
    # 2026-12-01 校準（CX453 ICN 計出 2h50m，實際 ~3h35m）：舊公式巡航速度＋細緩衝低估 block time。
    # 新公式用較低有效速度（計埋爬升／下降／航路比直線長）＋50 分鐘固定開銷（滑行＋程序），貼近真實；
    # 超長途速度再提高（巡航佔比高、航路較直），否則 LAX 等會高估成 2 小時。
    speed = 720 if km < 1500 else (800 if km <= 6000 else (860 if km <= 10000 else 950))
    buf = 50
    mins = round(km / speed * 60 + buf)
    mins = round(mins / 5) * 5  # 取至 5 分鐘，大致就得
    h, m = divmod(mins, 60)
    return f"{h}h{m:02d}m" if m else f"{h}h"
STAND_PREFIX_RE = re.compile(r"^([A-Za-z]+)(\d+.*)$")


def parse_actual(status: str, arrival: bool) -> str:
    """Actual arrival (ATA) / departure (ATD) time from a status string."""
    if not status:
        return "—"
    m = (ATA_RE if arrival else ATD_RE).search(status)
    return m.group(1) if m else "—"


def parse_est(status: str) -> str:
    """Estimated time (ETA/ETD) from a status like 'Est at 03:50 (30/09/2026)'."""
    if not status:
        return "—"
    m = EST_RE.search(status)
    return m.group(1) if m else "—"


def parse_status_date(status: str) -> str:
    """Date (YYYY-MM-DD) from a status like 'Est at 01:20 (03/10/2026)'; '' if none."""
    if not status:
        return ""
    m = DATE_RE.search(status)
    if not m:
        return ""
    return f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"


def infer_actual_date(flight_date: str, eta: str, actual: str) -> str:
    """Infer the date of an actual (ata/atd) time when the API gives no date.
    Delay direction uses 1200 min (20h), not 720: DL9887 delayed 15h11m
    (07:40->22:51) and DL087 delayed 13h50m (07:40->21:30) are genuine
    same-day delays; 720 misjudged them as the previous day. A >12h early
    arrival is implausible, so a long delay is always the same day; only a
    clock gap near 24h (both times hugging midnight) means the previous day.
    Early/cross-midnight direction keeps 720."""
    def _tm(t):
        m = re.match(r"(\d{1,2}):(\d{2})", t or "")
        return int(m.group(1)) * 60 + int(m.group(2)) if m else None
    em, am = _tm(eta), _tm(actual)
    if em is None or am is None:
        return flight_date
    try:
        base = datetime.strptime(flight_date, "%Y-%m-%d")
    except Exception:
        return flight_date
    if am > em + 1200:
        return (base - timedelta(days=1)).strftime("%Y-%m-%d")
    if am < em - 720:
        return (base + timedelta(days=1)).strftime("%Y-%m-%d")
    return flight_date

def fetch(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "hkia-flight-board/1.0"})
    with urllib.request.urlopen(req, timeout=TIMEOUT_SECS) as resp:
        if resp.status != 200:
            raise RuntimeError(f"API returned HTTP {resp.status}")
        return json.load(resp)


def prefix_gate(gate: str, prefix_map: dict) -> str:
    """Add the apron letter to a bare departure gate number when known.

    The departure API only reports bare numbers (e.g. "70"); the letter
    (e.g. "W") is learned from arrival stands. Never guess: unknown numbers
    are returned unchanged.
    """
    g = (gate or "").strip()
    if not g or g == "—" or g[0].isalpha():
        return gate
    letter = prefix_map.get(g)
    return (letter + g) if letter else gate


def parse_flight(f: dict, arrival: bool, cargo: bool) -> dict:
    status = (f.get("status") or "").strip()
    via_list = f.get("origin" if arrival else "destination") or []
    stand = (f.get("stand") if arrival else f.get("gate")) or ""
    est = parse_est(status)
    ata = parse_actual(status, arrival)
    status_date = parse_status_date(status)
    return {
        "flight_id": " / ".join(x.get("no", "") for x in f.get("flight", [])),
        "via": " / ".join(via_list),
        "reg": "—",
        "subtype": "—",
        "stand": stand.strip() or "—",
        "baggage": (f.get("baggage") or "").strip() or "—",
        "hall": (f.get("hall") or "").strip() or "—",
        "eta": (f.get("time") or "").strip(),
        "est": est,
        "est_date": status_date if est != "—" else "",
        "ata": ata,
        "ata_date": status_date if ata != "—" else "",
        "avg_dur": rough_duration(via_list[-1] if via_list else "") if arrival else "",
        "cargo": cargo,
        "cancelled": status.lower() == "cancelled",
        "status_raw": status,
    }


def _yday_has_unresolved(yday: dict) -> bool:
    """True if yesterday still has a PASSENGER flight that hasn't arrived/departed.

    A flight is unresolved when it is not cancelled and has no actual
    time yet (ata == "—"; parse_flight stores the actual time under
    "ata" for both arrivals and departures). Cargo flights (cargo=True)
    do NOT lift the freeze — they are often delayed overnight and would
    keep yesterday re-fetching almost every day; only passenger flights
    (cargo=False) do. Such a flight's est, stand or ata can still change,
    so yesterday must be re-fetched instead of frozen. Returns False when
    every passenger flight is resolved or cancelled (the normal case).
    """
    for tk in ("arrival", "departure"):
        for f in (yday or {}).get(tk, []) or []:
            if f.get("cargo"):
                continue
            if f.get("cancelled"):
                continue
            if (f.get("ata") or "—") == "—":
                return True
    return False


def main() -> int:
    now = datetime.now(HKT)
    # UI 只顯示 3 日（昨天/今天/明天）；後日唔再攞（冇任何消費者）。
    dates = [(now + timedelta(days=d)).strftime("%Y-%m-%d") for d in (-1, 0, 1)]

    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(script_dir)
    out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(project_root, "data.json")

    # Previous stands/ests, keyed by (date, tab, flight_id), for stand-change
    # detection and for preserving last-known estimated times.
    old_payload = None
    old_stands = {}
    old_ests = {}
    old_stand_olds = {}
    old_stand_miss = {}
    old_stand_lasts = {}
    old_est_hists = {}
    old_stand_hists = {}
    if os.path.exists(out_path):
        try:
            with open(out_path, encoding="utf-8") as fh:
                old_payload = json.load(fh)
            for d, day in (old_payload.get("days") or {}).items():
                for tk in ("arrival", "departure"):
                    for f in day.get(tk, []):
                        old_stands[(d, tk, f.get("flight_id"))] = f.get("stand")
                        if f.get("stand_old"):
                            old_stand_olds[(d, tk, f.get("flight_id"))] = f.get("stand_old")
                        if f.get("stand_last"):
                            old_stand_lasts[(d, tk, f.get("flight_id"))] = f.get("stand_last")
                        if f.get("stand_miss"):
                            old_stand_miss[(d, tk, f.get("flight_id"))] = f.get("stand_miss")
                        if f.get("est") and f.get("est") != "—":
                            old_ests[(d, tk, f.get("flight_id"))] = (f.get("est"), f.get("est_date") or "")
                        if f.get("est_hist"):
                            old_est_hists[(d, tk, f.get("flight_id"))] = list(f["est_hist"])
                        if f.get("stand_hist"):
                            old_stand_hists[(d, tk, f.get("flight_id"))] = list(f["stand_hist"])
        except (json.JSONDecodeError, OSError) as exc:
            print(f"WARN: existing data.json unreadable ({exc}), rewriting", file=sys.stderr)
            old_payload = None

    # Stand letter-prefix map (number -> letter, e.g. "70" -> "W"), learned
    # from arrival stands which carry the prefix; applied to departure gates
    # which the API only reports as bare numbers. Add-only: an existing
    # mapping is never overwritten, and unknown numbers are never guessed.
    prefix_path = os.path.join(project_root, "stand_prefix.json")
    prefix_map = {}
    if os.path.exists(prefix_path):
        try:
            with open(prefix_path, encoding="utf-8") as fh:
                prefix_map = json.load(fh) or {}
        except (json.JSONDecodeError, OSError) as exc:
            print(f"WARN: stand_prefix.json unreadable ({exc}), starting empty", file=sys.stderr)
    map_changed = False

    # 尋日沿用決定：06:00 後尋日已成定局，若上一版 data.json 有尋日成段，
    # 就成段沿用唔再打 API（慳 4 次請求，亦少啲 timeout 機會）。
    # 上一版冇尋日（首次運行／爛檔）就照攞，安全性優先，唔會丟失成日。
    # 2026-11-15 例外：若尋日仲有未解決嘅客機航班（未取消、未有實際時間，
    # 例如嚴重延誤跨午夜嘅 CX879D），預計時間／bay／到埗時間仲會變，
    # 就唔凍結，照攞尋日，等班機解決咗先恢復凍結。貨機唔計——貨機成日
    # 通宵延誤，計埋會搞到日日都唔凍結。
    old_days = (old_payload or {}).get("days") or {}
    carry_yday = None
    if (now.hour >= 6 and dates[0] in old_days
            and isinstance(old_days[dates[0]], dict)
            and old_days[dates[0]].get("arrival") and old_days[dates[0]].get("departure")):
        if _yday_has_unresolved(old_days[dates[0]]):
            print(f"  {dates[0]}: has unresolved passenger flights, re-fetching (not frozen)")
            fetch_dates = dates
        else:
            carry_yday = old_days[dates[0]]
            fetch_dates = dates[1:]
            print(f"  {dates[0]}: carried over from previous data.json (after 06:00)")
    else:
        fetch_dates = dates

    days = {}
    missing = {}
    skipped_bad = 0
    try:
        for date in fetch_dates:
            day = {}
            for arrival in (True, False):
                key = "arrival" if arrival else "departure"
                flights = []
                for cargo in (False, True):
                    url = API_URL.format(
                        date=date,
                        cargo=str(cargo).lower(),
                        arrival=str(arrival).lower(),
                    )
                    groups = fetch(url)
                    grp = next((g for g in groups if g.get("date") == date), None)
                    if grp is None:
                        print(f"WARN: no group for {date} in {url}", file=sys.stderr)
                        missing[(date, key)] = missing.get((date, key), 0) + 1
                        continue
                    for f in grp.get("list", []):
                        try:
                            fl = parse_flight(f, arrival, cargo)
                        except Exception as exc:
                            print(f"WARN: skipping bad flight record for {date} {key} cargo={cargo}: {exc}", file=sys.stderr)
                            skipped_bad += 1
                            continue
                        # 保留上次已知嘅預計時間（要喺排序之前做，等排序用啱時間）：
                        # status 由 "Est at XX:XX" 轉做 Final Call/Boarding 等之後，
                        # API 唔再俾預計時間，但舊嘅仍然有效（未有實際時間先保留）。
                        if fl["est"] == "—" and fl["ata"] == "—":
                            oe = old_ests.get((date, key, fl["flight_id"]))
                            if oe:
                                fl["est"], fl["est_date"] = oe[0], oe[1]
                        # 改動歷史鏈（詳情顯示「原定 → 第一次 → 第二次」）：
                        # est_hist = [原定 eta, ...中間 est, 而家 est]，最多 6 個（eta＋4 中間＋而家）。
                        _ph = old_est_hists.get((date, key, fl["flight_id"]))
                        _pe = (old_ests.get((date, key, fl["flight_id"])) or (None,))[0]
                        _ce = fl["est"]
                        if _ce and _ce != "—" and _ce != fl["eta"]:
                            if _ph and len(_ph) >= 2:
                                if _ce != _ph[-1]:
                                    _nh = _ph + [_ce]
                                    if len(_nh) > 6:
                                        _nh = [_nh[0]] + _nh[-5:]
                                    fl["est_hist"] = _nh
                                else:
                                    fl["est_hist"] = list(_ph)
                            elif _pe and _pe != "—" and _pe != fl["eta"] and _ce != _pe:
                                fl["est_hist"] = [fl["eta"], _pe, _ce]
                        if arrival:
                            # Learn number -> letter from arrival stands.
                            pm = STAND_PREFIX_RE.match(fl["stand"])
                            if pm:
                                num, letter = pm.group(2), pm.group(1)
                                if num in prefix_map:
                                    if prefix_map[num] != letter:
                                        print(f"WARN: stand {num} maps to both {prefix_map[num]} and {letter}; keeping {prefix_map[num]}", file=sys.stderr)
                                else:
                                    prefix_map[num] = letter
                                    map_changed = True
                        else:
                            # Departure API only gives bare gate numbers.
                            fl["stand"] = prefix_gate(fl["stand"], prefix_map)
                        flights.append(fl)
                # Sort by most relevant time: actual (ATA/ATD) if landed/departed,
                # else estimated (EST), else scheduled (STA/STD).
                flights.sort(key=lambda fl: fl["ata"] if fl["ata"] != "—" else (fl["est"] if fl["est"] != "—" else fl["eta"]))
                for i, fl in enumerate(flights, start=1):
                    fl["no"] = i
                # 實際時間嘅日期推斷：API 好多時唔俾日期，得個鐘數。
                # 如果實際比原定早／遲超過 12 小時，好可能係前一日／後一日
                #（例如 00:10 嘅機 23:39 到，係前一晚早到，唔係今日未來）。
                for fl in flights:
                    for ak, dk in (("ata", "ata_date"), ("atd", "atd_date")):
                        t = fl.get(ak)
                        if t and t != "—" and not fl.get(dk):
                            fl[dk] = infer_actual_date(date, fl.get("eta"), t)
                # Sanity: 實際時間（連正確日期）唔可以係未來超過 30 分鐘
                for fl in flights:
                    for ak, dk in (("ata", "ata_date"), ("atd", "atd_date")):
                        t = fl.get(ak)
                        d = fl.get(dk) or date
                        if t and t != "—":
                            m = re.match(r"(\d{1,2}):(\d{2})", t)
                            if m:
                                try:
                                    adt = datetime.strptime(f"{d} {t}", "%Y-%m-%d %H:%M").replace(tzinfo=HKT)
                                    if adt > now + timedelta(minutes=30):
                                        print(f"  WARN: {fl['flight_id'][:24]} {ak}={t} ({d}) 係未來，清除", file=sys.stderr)
                                        fl[ak] = "—"
                                        fl[dk] = ""
                                except Exception:
                                    pass
                day[key] = flights
                n_cargo = sum(1 for fl in flights if fl["cargo"])
                print(f"  {date} {key}: {len(flights)} flights ({n_cargo} cargo)")
            days[date] = day
        # MED-08：同一 (date, tab) 客＋貨兩組全缺 = 數據唔完整，唔寫檔（fail-closed）；
        # 單組缺淨係 WARN 照寫（API 對真空組合唔回 group 嗰陣唔好凍結成條 pipeline）
        _bad = sorted(k for k, c in missing.items() if c >= 2)
        if _bad:
            print(f"ERROR: no data for {', '.join(f'{d} {t}' for d, t in _bad)}, refusing to write", file=sys.stderr)
            return 1
    except Exception as exc:  # timeout, HTTP error, bad JSON...
        print(f"ERROR: failed to fetch flight data: {exc}", file=sys.stderr)
        return 1

    # Stand-change detection (second pass, so departure gates are already
    # prefixed with the final map; old bare numbers are normalized the same
    # way to avoid false "changed" flags on the migration run).
    #
    # Policy (user 2026-10-04):
    # - A change shows as new (old), e.g. W61 (S33). If it changes again,
    #   the previous new becomes the old: C (B).
    # - The marker persists until the flight actually operates (has an
    #   actual time); afterwards only the final stand is kept.
    # - If the API temporarily drops the stand, the last known stand and
    #   marker are kept instead of showing "—". (The old `continue` here
    #   silently dropped stand_old whenever the API omitted the gate.)
    # - If the API drops the stand 6 times in a row (~1 hr), treat it as
    #   genuinely cancelled: show "—" and clear the marker — but the last
    #   real stand is still remembered in stand_last (Option 3, 2026-11-04),
    #   so if a NEW stand appears afterwards it still counts as a change
    #   (S11 → — → S41 shows red); stand_last is consumed and cleared as
    #   soon as a real stand returns, and cleared after the flight operates.
    #   (Was 3 until
    #   2026-10-21: that night the feed flickered stand-less for exactly 3
    #   runs while the airport app kept showing the stand — DL089/CX843 —
    #   so 3 was too tight; genuine takeovers are still caught instantly by
    #   the time-aware rule below.)
    # - If the old stand is now occupied by a DIFFERENT flight at nearly the
    #   same time (same date, within 90 min — aircraft swap: the bay was
    #   reassigned), show "—" immediately. Stands are reused all day, so an
    #   appearance hours away or on another date is NOT a takeover.
    def _norm(k, s):
        return prefix_gate(s, prefix_map) if k == "departure" else s

    # 今次所有航班佔用緊嘅泊位（用 display form），連日期＋有效時間一齊記：
    # 之後判「舊 bay 俾人搶咗」嗰陣，要同日＋時間相近（≤90 分鐘）先算數。
    # 泊位全日重用係常態，淨係「出現喺數據入面」唔代表俾人搶咗——
    # 2026-10-21 DL089(N60)/CX843(S49) 就係俾呢個時間盲點誤刪咗 bay。
    def _eff_mins(fl):
        for fld in ("ata", "est", "eta"):
            v = fl.get(fld)
            if v and v != "—":
                try:
                    hh, mm = v.split(":")[:2]
                    return int(hh) * 60 + int(mm)
                except Exception:
                    pass
        return None

    stand_users = {}
    for date in dates:
        day = days.get(date)
        if not day:
            continue
        for key in ("arrival", "departure"):
            for fl in day.get(key, []):
                s = fl.get("stand")
                if s and s != "—":
                    stand_users.setdefault(_norm(key, s), []).append((date, _eff_mins(fl)))

    for date in dates:
        day = days.get(date)
        if not day:
            continue
        for key in ("arrival", "departure"):
            for fl in day.get(key, []):
                k = (date, key, fl["flight_id"])
                prev = old_stands.get(k)
                prev_old = old_stand_olds.get(k)
                prev_last = old_stand_lasts.get(k)
                cur = fl["stand"]
                flown = bool(fl.get("ata") and fl["ata"] != "—")
                # 上次嘅 stand/stand_old/stand_last 轉做 display form 先比較
                prev_d = _norm(key, prev) if prev and prev != "—" else prev
                prev_old_d = _norm(key, prev_old) if prev_old and prev_old != "—" else prev_old
                prev_last_d = _norm(key, prev_last) if prev_last and prev_last != "—" else prev_last
                if flown:
                    # 起飛／降落後：只留最終泊位，唔再顯示變動
                    if (not cur or cur == "—") and prev_d and prev_d != "—":
                        fl["stand"] = prev_d
                    fl.pop("stand_old", None)
                    fl.pop("stand_last", None)
                    continue
                if not cur or cur == "—":
                    # API 今次冇俾泊位
                    miss = old_stand_miss.get(k, 0) + 1
                    # 舊 bay 俾咗另一班機（換飛機）：要同日＋時間相近先算真搶咗，即刻當取消
                    bay_taken = False
                    if prev_d and prev_d != "—":
                        my_t = _eff_mins(fl)
                        if my_t is not None:
                            for (ud, ut) in stand_users.get(prev_d, []):
                                if ud == date and ut is not None and abs(ut - my_t) <= 90:
                                    bay_taken = True
                                    break
                    # 記住上一個真實 bay：上一轉有就用佢，否則用之前記低嘅
                    last_real = prev_d if (prev_d and prev_d != "—") else prev_last_d
                    if bay_taken or miss >= 6:
                        # 真係冇咗：顯示 —，清 marker，但記低舊 bay 橋接下一轉
                        fl["stand"] = "—"
                        fl.pop("stand_old", None)
                        fl["stand_miss"] = miss
                        if last_real and last_real != "—":
                            fl["stand_last"] = last_real
                        else:
                            fl.pop("stand_last", None)
                    elif prev_d and prev_d != "—":
                        # 暫時甩：沿用上次已知嘅泊位＋變動標記（輸出本身係真實 bay，唔使橋接）
                        fl["stand"] = prev_d
                        if prev_old_d and prev_old_d != "—" and prev_old_d != prev_d:
                            fl["stand_old"] = prev_old_d
                        fl["stand_miss"] = miss
                        fl.pop("stand_last", None)
                    else:
                        # 上一轉已經係 —：繼續記低舊 bay，等之後出新 bay 嗰陣認得係變動
                        fl["stand_miss"] = miss
                        if last_real and last_real != "—":
                            fl["stand_last"] = last_real
                        else:
                            fl.pop("stand_last", None)
                    continue
                # 有泊位：reset miss count，橋接標記用完即清
                fl.pop("stand_miss", None)
                if prev_d and prev_d != "—" and prev_d != cur:
                    # 泊位變咗：上次嘅新（prev）變成今次嘅舊
                    fl["stand_old"] = prev_d
                elif prev_old_d and prev_old_d != "—" and prev_old_d != cur:
                    # 泊位冇變：上次嘅變動標記繼續留住，直到起飛／降落
                    fl["stand_old"] = prev_old_d
                elif prev_last_d and prev_last_d != "—" and prev_last_d != cur:
                    # Option 3 (2026-11-04)：上一轉係 —，但之前記低嘅真實 bay
                    # 同而家唔同（S11 → — → S41）：一樣算變動，紅色照出
                    fl["stand_old"] = prev_last_d
                fl.pop("stand_last", None)

    # 改動歷史鏈（bay）：stand_hist = [之前嘅 bay..., 而家嘅 bay]，最多 5 個。
    # 獨立一轉，唔掂上面嘅 stand 判斷邏輯；詳情顯示成條鏈（例如 W40 → S23 → S11）。
    for date in dates:
        day = days.get(date)
        if not day:
            continue
        for key in ("arrival", "departure"):
            for fl in day.get(key, []):
                k = (date, key, fl["flight_id"])
                cur = fl.get("stand")
                old = fl.get("stand_old")
                ph = old_stand_hists.get(k)
                if cur and cur != "—":
                    if ph and len(ph) >= 2:
                        if cur != ph[-1]:
                            nh = ph + [cur]
                            if len(nh) > 5:
                                nh = nh[-5:]
                            fl["stand_hist"] = nh
                        else:
                            fl["stand_hist"] = list(ph)
                    elif old and old != "—" and old != cur:
                        fl["stand_hist"] = [old, cur]
                elif ph and len(ph) >= 2:
                    # 而家冇 bay（甩咗）：歷史鏈留返，等 bay 返嚟嗰陣繼續（前端唔顯示，因為 stand 係 —）。
                    fl["stand_hist"] = list(ph)

    if map_changed:
        tmp_map = prefix_path + ".tmp"
        with open(tmp_map, "w", encoding="utf-8") as fh:
            json.dump(prefix_map, fh, ensure_ascii=False, indent=2, sort_keys=True)
            fh.write("\n")
        os.replace(tmp_map, prefix_path)
        print(f"OK: stand_prefix.json updated ({len(prefix_map)} mappings)")

    # 沿用嘅尋日成段加入（喺 stand pass 之後加，先唔影響今日/聽日嘅 stand 判斷；
    # 順手按日期順序重排，輸出結構同以前一致）
    if carry_yday is not None:
        days = {d: (carry_yday if d == dates[0] else days[d]) for d in dates}

    payload = {
        "generated_at": now.strftime("%Y-%m-%d %H:%M") + " HKT",
        "dates": dates,
        "days": days,
    }
    # data.json 本身就係 3 日版（昨天/今天/明天，UI 顯示用）

    # Idempotent: only rewrite when the data actually changed, so the CI
    # `git diff` check correctly reports "no change" and skips the commit.
    # (stand_old is part of days, so a newly detected / cleared stand change
    # counts as a change.)
    if old_payload is not None:
        if old_payload.get("dates") == dates and old_payload.get("days") == payload["days"]:
            total = sum(len(v) for d in days.values() for v in d.values())
            print(f"OK: no change ({total} flights), kept {out_path}")
            return 0

    tmp_path = out_path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp_path, out_path)

    # 2026-11-01 起停寫 data-full.json（已證實同 data.json 內容完全一樣，
    # repo 入面冇任何嘢讀佢；GitHub 上嘅舊版保留凍結，唔刪除）。

    total = sum(len(v) for d in days.values() for v in d.values())
    print(f"OK: wrote {total} flights for {dates[0]}..{dates[-1]} -> {out_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
