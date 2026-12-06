/* =========================================================
   Tonver — builds the product data Google Form + its responses sheet
   ---------------------------------------------------------
   1) Open https://script.google.com (signed in to your Google account) → New project
   2) Delete everything, paste this whole file, Save
   3) Choose createTonverForm at the top → Run → allow the permissions
   4) View → Logs (Execution log) shows the links: client link, edit link, sheet

   Question titles must stay as they are: scripts/products-csv.mjs reads the
   sheet by these titles.
   ========================================================= */
function createTonverForm() {
  const form = FormApp.create("Tonver — بيانات المنتجات");
  form
    .setDescription(
      "املأ الفورم ده مرة لكل منتج (عطر أو باكدج).\n" +
        "بعد ما تدوس إرسال، اضغط «إرسال رد آخر» عشان تضيف المنتج اللي بعده.\n" +
        "أي خانة مش عارف تملاها سيبها فاضية.\n" +
        "لو عايز تعدّل منتج بعتّه قبل كده: ابعته تاني بنفس الاسم الإنجليزي، وآخر نسخة هي اللي هتتحسب."
    )
    .setConfirmationMessage("تم حفظ المنتج ✓  اضغط «إرسال رد آخر» عشان تضيف المنتج اللي بعده.")
    .setShowLinkToRespondAgain(true)
    .setProgressBar(true)
    .setCollectEmail(false);

  const numberOnly = FormApp.createTextValidation()
    .requireNumberGreaterThanOrEqualTo(0)
    .setHelpText("اكتب رقم بس (بالأرقام الإنجليزي) من غير ج.م")
    .build();

  const text = (title, help, required) =>
    form.addTextItem().setTitle(title).setHelpText(help || "").setRequired(!!required);
  const para = (title, help) => form.addParagraphTextItem().setTitle(title).setHelpText(help || "");

  /* ---------- 1) basics ---------- */
  form
    .addMultipleChoiceItem()
    .setTitle("الفئة")
    .setChoiceValues(["للرجال", "للنساء", "للجنسين", "باكدج"])
    .setRequired(true);
  text("الاسم بالإنجليزي", "الاسم اللي هيظهر على الموقع. مثال: Tobacco Vanilla", true);
  text("الاسم بالعربي", "مثال: توباكو فانيلا");
  text("السعر (ج.م)", "مثال: 650", true).setValidation(numberOnly);
  text("السعر قبل الخصم", "لو المنتج عليه خصم اكتب السعر القديم (لازم يكون أكبر من السعر). لو مفيش خصم سيبها فاضية.").setValidation(numberOnly);
  text("الحجم", "مثال: 100ml — للباكدج: 5 × 10ml");
  form
    .addMultipleChoiceItem()
    .setTitle("نفذت الكمية؟")
    .setChoiceValues(["لا", "نعم"]);

  /* ---------- 2) product page ---------- */
  form
    .addPageBreakItem()
    .setTitle("صفحة المنتج")
    .setHelpText("الكلام اللي بيظهر في صفحة المنتج. اكتب بالإنجليزي والعربي لو تقدر، أو واحد منهم بس.");
  text("سطر صغير فوق الاسم (إنجليزي)", "3 كلمات بتوصف الريحة. مثال: WARM · SMOKY · ORIENTAL");
  text("سطر صغير فوق الاسم (عربي)", "مثال: دافي · مدخّن · شرقي");
  text("مستوحى من (إنجليزي)", "للعطور بس — لو مستوحى من عطر معروف. مثال: Inspired by …");
  text("مستوحى من (عربي)", "مثال: مستوحى من …");
  para("الوصف (إنجليزي)", "فقرة قصيرة عن المنتج.");
  para("الوصف (عربي)", "فقرة قصيرة عن المنتج.");
  para(
    "النوتات / محتويات الباكدج (إنجليزي)",
    "للعطر: Top / Heart / Base — كل واحدة في سطر.\nللباكدج: العطور اللي جوه، كل عطر في سطر. مثال: • Tobacco Vanilla — 10ml"
  );
  para("النوتات / محتويات الباكدج (عربي)", "نفس اللي فوق بالعربي.");
  para("الثبات والفوحان (إنجليزي)", "مثال: Longevity: 8–10 hours");
  para("الثبات والفوحان (عربي)", "مثال: الثبات: 8–10 ساعات");

  /* ---------- 3) photos (upload questions are added by hand, see log) ---------- */
  form
    .addPageBreakItem()
    .setTitle("الصور")
    .setHelpText("صورة واضحة للمنتج، ويُفضّل تكون مربعة والخلفية واحدة لكل المنتجات.");

  /* ---------- responses sheet ---------- */
  const ss = SpreadsheetApp.create("Tonver — بيانات المنتجات (الردود)");
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log("✓ Form ready");
  Logger.log("Client link (send this): " + form.getPublishedUrl());
  Logger.log("Edit the form: " + form.getEditUrl());
  Logger.log("Responses sheet: " + ss.getUrl());
  Logger.log(
    "LAST STEP (by hand — Google does not let scripts add uploads): open the edit link, go to the «الصور» section, " +
      "add a «File upload» question titled «الصورة الأساسية» (required, 1 file, images only, 10 MB), " +
      "then a second one titled «الصورة التانية» (optional)."
  );
}
