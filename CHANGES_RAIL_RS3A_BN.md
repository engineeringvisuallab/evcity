# রেলওয়ে RS-3a: South Interchange এখন একটাই বড় স্টেশন (২২ ডিসেম্বর ২০২৬)

## কী বদলাল
- স্টেশন (350,1450) থেকে সরে (540,1220) এর কাছে গেছে (আগের জায়গা দক্ষিণের নদীর পাশে ছিল)।
- তিনটি লাইন এখন একই অক্ষে, পাশাপাশি লেনে আসে (`STATION_LAYOUT`)।
- `south-1`, `ring-south` এর রুট বদলেছে; central-এ south-1 এর আগের অ্যাপ্রোচ কোণ রাখা হয়েছে (`ARRIVAL_PIN`)।
- নতুন লাইনের ওপর পড়া ১০টি fill বিল্ডিং বাদ (`src/buildings/RailRemoved.ts`)। হাতে বসানো কোনো বিল্ডিং বাদ যায়নি।

## পরীক্ষা
- rail-plan-test: ৩টি FAIL (মূল কোডে ছিল ৫টি)। rail-mesh-test: OK। tsc: OK।
- rail-building-check: লাইনের ৬ মিটারের মধ্যে কোনো বিল্ডিং নেই।
- rail-link-test: ১টি FAIL (আগেও ১টি ছিল)। people-rail-test: ১৩৭টি FAIL (আগে ১৫২টি)।

## পরে করার কাজ
- রাস্তার ওপর রেলের ফাঁকা কম (দরকার ৭ মি): J1-S (5.3), R2-32 (5.2), R2-33 (5.3), R6-5 (5.8), সবগুলো ring-south-এ।
- স্টেশনের বড় যৌথ ছাদ, কনকোর্স ও টিকিট হলের ডিজাইন।
- গেম চালিয়ে চোখে দেখে যাচাই।

## RS-3b: track সোজা করা
- south-1 <-> south-2 এখন একটাই সোজা through line। ring-south পশ্চিম পাশে ২৬ মি দূরে, তাই আর কাটাকাটি নেই।
- আরও ১টি fill বিল্ডিং বাদ (মোট ১১টি)।
- বাকি: বড় একক ছাদ, চওড়া platform, concourse ও ticket hall।

## RS-4: North Hub + Airport এক স্টেশন
- north-hub স্টেশন ও airport-branch লাইন বাদ; north-1 ও ring-north এখন airport-এ যায়।
- ring-north <-> ring-northeast সোজা through; north-1 দক্ষিণ পাশে।
- north-1 এর ওপর পড়া ১৭টি fill বিল্ডিং বাদ। ট্রেন এখন ৬টি (আগে ৭টি)।
