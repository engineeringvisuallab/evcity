# EVCity Railway: design নিয়ম, audit ও কাজের ধাপ (২২ ডিসেম্বর ২০২৬)

## ১. Design নিয়ম (প্রস্তাব, গেমের জন্য)
| বিষয় | মান |
|---|---|
| সর্বনিম্ন বাঁক (main line) | ২৫০ মি (কোডের `minRadius`) |
| স্টেশন link-এর বাঁক | কমপক্ষে ১২০ মি |
| সর্বোচ্চ ঢাল | ২.৫% |
| রেল রাস্তার ওপরে | ফাঁকা ৭ মি |
| রাস্তা রেলের ওপরে | ফাঁকা ৯ মি |
| স্টেশন | সোজা ও সমতল, platform ১৫০ মি, switch platform-এর বাইরে |
| লাইন কাটাকাটি | যাত্রী লাইনে সমতলে crossing নয়, flyover দিয়ে |

## ২. এখনকার অবস্থা (মাপা)
**বাঁক ২৫০ মি-র কম:** ring-south ১৫৮, ring-northeast ১৭৮, north-1 ২২৩, ring-west ২২৬।

**ঢাল:** সব লাইন ২.৫%-এর মধ্যে।

**রাস্তার ফাঁকা কম: ২০টি** (আমার স্টেশন সরানোর আগে ছিল ৯টি)।
- north-1: R6-6B, J1-N, R2-13, C-3, R4-10, M8
- ring-north: R2-74 (২ জায়গা), R4-10, M8
- ring-south: J1-S, R2-33, R2-32, R6-5
- অন্য: R6-5/south-1, M8/south-2, R6-RVE1 ও J1-E/east-1, M8/east-2, M8/west-nw

**অন্য সমস্যা**
- রেলের মাটির কাজ ১২৪টি probe-এ রাস্তা বদলে দিচ্ছে (সর্বোচ্চ ৪.৯১ মি)।
- ৪৩০টির মধ্যে ৫১টি formation নমুনা design level-এ নেই।
- Central-এ ১২টি সমতল diamond crossing আছে।
- স্টেশনে আলাদা আলাদা platform ও ছাদ; একক station building নেই।
- কিছু train platform-এর মাঝখান থেকে ০.৬৯ মি সরে দাঁড়ায়।

## ৩. কাজের ধাপ (একবারে এক ধাপ, তারপর OK)
1. **RD-1 ফাঁকা:** ২০টি crossing-এ রেলের level ঠিক করা, ২.৫% ঢাল রেখে।
2. **RD-2 বাঁক:** ৪টি লাইনের বাঁক ২৫০ মি বা বেশি।
3. **RD-3 মাটির কাজ:** রাস্তা বদলানো ও formation-এর ভুল।
4. **RD-4 Central:** diamond crossing বাদ, দিক অনুযায়ী platform; দরকারে flyover।
5. **RD-5 স্টেশন:** চওড়া platform, একক ছাদ, concourse, ticket hall।
6. **RD-6 যাচাই:** train test, গেমে চালিয়ে দেখা।

প্রতি ধাপে PASS/FAIL তালিকা; যে পরীক্ষা চালানো হয়নি তা NOT RUN লেখা হবে।

## RD-1 ফল (২২ ডিসেম্বর ২০২৬)
- roadClearance 5.2 -> 7.15, underRoadDrop 7.4 -> 9.1, M8|west-nw drop 11.5।
- রাস্তার ফাঁকা: ২০ FAIL -> ০ (PASS)।
- formation ভুল: ৫১ -> ২৩। rail-mesh ও building check: PASS। rail-plan-test: ৩ FAIL।
- rail-link-test: ১ FAIL (collider সংখ্যা)। train-sim-test: ১৮ FAIL।
- খারাপ হয়েছে: south-1 ঢাল ২.৭৪%, south-2 ২.৮৪% (নিয়ম ২.৫%)। পরের ধাপে ঠিক করতে হবে।
- গেমে চালিয়ে দেখা: NOT RUN।

## RD-2 ফল (আংশিক)
- curveGoal 150 -> 260, curveMove 90 -> 120। ring-northeast ১৭৮ -> ২৮৮, ring-west ২২৬ -> ২৯১ (PASS)।
- FAIL: ring-south ১৮১, north-1 ২০৩ (নিয়ম ২৫০)। FAIL: south-1 ঢাল ২.৭৪%, south-2 ২.৮৪%।
- রাস্তার ফাঁকা ০ FAIL। আরও ৬টি fill বিল্ডিং বাদ। tsc, rail-mesh PASS। rail-plan-test ৩, link ১, train ১৬ FAIL।
- পরের কাজ: ওই দুই লাইনের বাঁক আর দক্ষিণের ঢালের জন্য স্টেশনের কাছে আলাদা alignment।
