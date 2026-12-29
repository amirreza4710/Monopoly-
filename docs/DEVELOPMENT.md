# راهنمای فنی و آزمون

[وضعیت شاخه‌ها](PROJECT.md) · [راهنمای ایجنت](../AGENTS.md) · [نقشهٔ راه](../ROADMAP.md)

## اجرای ایزوله

از ریشهٔ مخزن با Node.js 24 یا نسخهٔ سازگار با `node:sqlite` اجرا کنید. وابستگی npm برای اجرای سرور لازم نیست. فرمان‌های زیر برای پوستهٔ لینوکس‌اند.

```sh
node --version
node -e "require('node:sqlite')"
scratch=$(mktemp -d)
LOCAL_TEST=1 DATA_DIR="$scratch" PORT=8080 node server.cjs
```

[بازی محلی](http://127.0.0.1:8080/) را با همین میزبان باز کنید. برای تست دو حساب، از دو پروفایل مجزا استفاده کنید. اجرای مستقیم HTML برای مسیر آنلاین کافی نیست. برای حفظ اتاق‌ها هنگام راه‌اندازی مجدد، همان مسیر داده را نگه دارید. ذخیره‌های محلی به مرورگر و مبدأ آن وابسته‌اند.

## نقشهٔ کد و مسیر داده

| وظیفه | محل و نقطهٔ ورود | نکتهٔ نگهداری |
| --- | --- | --- |
| راه‌اندازی و انتخاب حالت | `public/index.html` و `public/js/journey.js` | مسیر مهمان و مسیر باز کردن دعوت را جداگانه بیازمایید |
| منطق محلی | `public/index.html`، توابع `initGame`، `rollDiceFor`، `landOn`، `startAuction` | وضعیت بازی در `G` و خانه‌ها در `BOARD` هستند. تغییر زمان انیمیشن نباید جریان تصادف را عوض کند |
| ورود و اتاق | `public/online.js`، توابع `openNet`، `watchNet`، `showNet` و `sendNet` | درخواست به `POST /api` می‌رود. همگام‌سازی با poll نسخه‌دار است. پاسخ دیررس نباید وضعیت جدید را بازنویسی کند |
| مرجع بازی آنلاین | `server.cjs` و تابع صادرشدهٔ `play` در `game.cjs` | سرور حساب، صندلی، نسخه و ذخیره را نگه می‌دارد. موتور برای هر عملیات وضعیت جدا دارد. تغییر HTML خودکار وارد این موتور نمی‌شود |
| ذخیرهٔ دستگاه | `public/index.html`، توابع `saveGame`، `archiveMatch` و `verifyBackup` | کلید `mono.local.5` در localStorage شامل بازی‌ها و تاریخچه است. حالت خطا، تلاش دوباره، دریافت پشتیبان و خواندن ذخیرهٔ قدیمی را حفظ کنید |
| ذخیرهٔ سرور | `server.cjs`، فایل `game.sqlite` در DATA_DIR | جداول accounts، sessions، rooms و seats. پشتیبان مرورگر جایگزین نسخهٔ پشتیبان SQLite نیست |
| طراحی | `public/styles/{tokens,components,mobile,journey,table,events}.css`، `public/assets/` و `public/online.css` | رنگ، فونت و تم را از توکن‌ها بگیرید. حاشیهٔ امن، ارتفاع واقعی و فضای نوار ابزار را حفظ کنید |
| نمایش نتیجهٔ حرکت | `public/js/events.js`، `presentation.js`، `motion.js` و `audio.js` | رخداد حل‌شده به صف می‌رود. در آنلاین `showNet` اعلان تازه را با نسخه تشخیص می‌دهد. از روی متن اخبار نتیجهٔ مالی را بازسازی نکنید |
| ربات‌ها | `public/js/rivals.js` و تصمیم‌گیری محلی در HTML | شناسه‌های ۸، ۹ و ۱۰ بعد از هشت سبک قدیمی‌اند. واکنش ربات باید محدود و هماهنگ با صف باشد |
| نتیجه | `public/js/story.js`، `matchReport` در HTML و گزارش آنلاین در سرور | از مبلغ تسویه‌شده استفاده کنید. تساوی، نبود اجاره و نبود Web Share را پوشش دهید |
| چالش روزانه | `playDaily` و `public/js/daily.js` | دانهٔ عددی YYYYMMDD در Asia/Tehran، سه ربات ثابت و هشت دور. بیشترین ثروت، سریع‌ترین برد و تداوم روزها از تاریخچه محاسبه می‌شوند |

**مثال عیب‌یابی** — اگر کارت دوبار دیده می‌شود، ابتدا بررسی کنید آیا وضعیت مالی هم دوبار تغییر کرده است. اگر فقط نمایش تکرار شده، مسیر نسخهٔ اتاق، اعلان‌های ذخیره و صف را بررسی کنید. اگر پرداخت هم تکراری است، آزمون موتور و ثبت حرکت را پیش از تغییر رابط بررسی کنید.

## اجرای آزمون‌ها

Python 3، Playwright و Chromium سیستم در `/usr/bin/chromium` لازم‌اند. بعضی تست‌ها پوشهٔ موقت را کنار ریشهٔ مخزن می‌سازند. از محیط توسعه با دسترسی نوشتن استفاده کنید. اسکریپت‌ها را جداگانه اجرا کنید تا بخش اصلی هر فایل فراخوانی شود.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install playwright
test -x /usr/bin/chromium || exit 1
node tests/bot.cjs || exit 1
for suite in tests/*.py; do
  echo "$suite"
  python3 "$suite" || exit 1
done
```

پانزده اسکریپت پایتون و یک اسکریپت Node برای آزمون در پوشهٔ `tests` وجود دارد. پوشهٔ محیط مجازی را کامیت نکنید.

| هنگام تغییر | حداقل آزمون مرتبط در v0.7 |
| --- | --- |
| حساب، کد دعوت، نسخهٔ اتاق و راه‌اندازی مجدد | `tests/auth.py`، `tests/invites.py`، `tests/rooms.py` |
| ذخیره و پشتیبان | `tests/saves.py`، `tests/daily.py` |
| مراحل ورود، موبایل، تنظیمات و تاس متوازن | `tests/journey.py`، `tests/polish.py`، `tests/redesign.py` |
| کاشی، کارت، نمایش و صف آنلاین | `tests/events.py`، `tests/art.py` |
| ربات، نتیجه و چالش | `tests/rivals.py`، `tests/story.py`، `tests/daily.py` |
| ربات، گزینه‌های منو، ورود امضاشده و اعلان | `tests/bot.cjs` و `tests/bot_login.py` |
| فرم و گزارش پایلوت، رابط تلگرام و دعوت | `tests/pilot.py`، `tests/telegram.py` و `tests/invites.py` |

تایپ‌چک زیر فقط فایل‌های JS در پوشهٔ مشخص‌شده را بررسی می‌کند. کد تعبیه‌شده در HTML و رفتار واقعی مرورگر به آزمون‌های مستقل نیاز دارند.

```sh
node --check game.cjs && node --check server.cjs && node --check public/online.js && node --check public/launch.js && node --check tools/pilot-report.cjs
npx --yes -p typescript@5.9.3 tsc --noEmit --allowJs --checkJs --skipLibCheck --target es2022 public/js/*.js
docker build -t monopoly:local .
```

## بازاجرای ۸۱ سناریوی موتور آنلاین

با تاریخچهٔ کامل گیت، بلوک زیر را از ریشه اجرا کنید. خروجی کامل یک حرکت از وضعیت ورودی یکسان با مرجع `a396d00` مقایسه می‌شود. ۳۶ کارت، ۴۰ موقعیت و ۵ حالت ویژهٔ زندان یا جفت پوشش داده می‌شوند. این مقایسه از آزمون‌های مرورگر جداست. اگر دو موتور عیناً یکسان باشند، ارزش اصلی آن ثبت مبنای مقایسه برای تغییرات آینده است. این تست برابری کلاینت محلی با موتور آنلاین را اثبات نمی‌کند.

```sh
base=$(mktemp -d)
git show a396d00:game.cjs > "$base/base.cjs" || exit 1
BASE="$base/base.cjs" node <<'JS'
const assert=require('node:assert/strict')
const baseline=require(process.env.BASE),updated=require('./game.cjs')
;(async()=>{
 const names=['آرش','پریسا','کاوه'],start=await baseline(names,0,null,0,{})
 let count=0
 async function run(setup,op='doRoll'){
  const input=structuredClone(start),p=input.state.players[0]
  p.diceBag=[[1,2]]
  setup(input.state,p,input)
  const events=[]
  const result=await updated(names,0,structuredClone(input),0,{op},e=>events.push(e))
  assert.deepStrictEqual(result,await baseline(names,0,input,0,{op}))
  count++
  return events
 }
 for(const deck of ['chance','cc'])for(const c of start.state.decks[deck]){
  const events=await run((g,p)=>{p.pos=deck==='cc'?14:4;g.decks[deck]=[c]})
  assert.equal(events[0].card,c.id)
 }
 for(let pos=0;pos<40;pos++)await run((g,p)=>{p.pos=(pos+37)%40})
 for (let i=0;i<3;i++)await run((g,p)=>{p.jail=true;p.pos=10;p.jailTurns=i})
 await run((g,p)=>{p.jail=true;p.pos=10},'payToLeaveJail')
 await run((g,p)=>{p.pos=20;p.diceBag=[[1,1]];g.doubles=2})
 assert.equal(count,81)
 console.log('PASS full state, logs, board and RNG match previous implementation:',count)
})()
JS
```

## کنترل نسخهٔ قابل انتشار

- نماهای دوبعدی و سه‌بعدی را با پنل بسته، دو تم و عرض‌های ۳۶۰، ۳۹۰، ۴۳۰ و ۱۲۸۰ بررسی کنید. لبه‌های تخته، کاشی «برو به زندان»، اسکرول مرکز، لمس و خوانایی متن مهم‌اند.
- روی Android و iOS واقعی، کپی و ارسال دعوت، ورود دوست، قطع و وصل شبکه، دانلود و ارسال تصویر فارسی، صدای اولین لمس، لرزش در صورت پشتیبانی و تحویل گوشی را بررسی کنید. دستگاه و مرورگر آزموده‌شده را بنویسید.
- پیش از انتشار، شناسهٔ کامیت، نتیجهٔ آزمون‌ها، پیش‌نمایش، تأیید انتشار، ساخت قبلی و اتصال دیسک پایدار را ثبت کنید. در تولید LOCAL_TEST خاموش است و مسیر پیش‌فرض دیسک `/data` است. برای تغییر طرح داده، پشتیبان سازگار با WAL و بازیابی آزمایشی لازم است.
- فرمان‌های انتشار و بازگشت در [README](../README.md) آمده‌اند. بازگردانی بیلد برنامه SQLite را به وضعیت قبلی نمی‌برد. پس از انتشار، فایل‌های عمومی و یک اتاق آزمایشی را بررسی کنید. هیچ داده یا شناسهٔ خصوصی را وارد گزارش عمومی نکنید.
