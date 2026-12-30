import type { Language } from "@prisma/client";
import type { Policies } from "@/lib/policies";
import { fill } from "./shop";

/**
 * Starting texts for a shop's policy pages. They describe only what the shop really does, and
 * the merchant has to read and save them before a customer sees them.
 */
const en: Policies = {
  returns: `Please check your order when you receive it.

You can return a product within 3 days of delivery if it is damaged, faulty or not what you ordered. It must be unused and in its original packaging.

How to return a product
1. Contact {shop} and tell us your order number.
2. Send us a picture of the problem if we ask for one.
3. We tell you how to send the product back.

After we receive and check the product, we send a replacement or give your money back within 7 days. If the mistake was ours, we pay the return delivery.`,
  delivery: `We deliver to the areas you can choose at checkout. The delivery fee is shown there before you place the order.

Orders usually arrive within 1 to 3 days inside Dhaka and 3 to 5 days outside Dhaka. We may call you to confirm the order first.

You can follow your order on the "Track order" page with your order number and mobile number.

Payment is in cash when you receive the order.`,
  privacy: `When you place an order, {shop} asks for your name, mobile number and delivery address. We use them to confirm, deliver and support your order, and to keep our sales records.

We share your name, number and address with the delivery service that brings your order. We do not sell your information.

This website uses cookies to remember your cart and your language.

To ask what we have saved about you, or to have it corrected or deleted, contact us. We may have to keep sales records that the law requires.`,
  terms: `By placing an order you agree to these terms.

Prices are in the currency shown. Any VAT and the delivery fee are added at checkout, and you see the total before you order.

An order depends on the products being in stock. If we cannot deliver an order, we tell you and cancel it.

Please give a correct name, mobile number and address. We may cancel an order that we cannot confirm.

Our return policy and delivery policy are part of these terms.`,
};

const bn: Policies = {
  returns: `পণ্য হাতে পেয়ে অনুগ্রহ করে দেখে নিন।

পণ্য নষ্ট, ত্রুটিপূর্ণ বা ভুল হলে ডেলিভারির ৩ দিনের মধ্যে ফেরত দেওয়া যাবে। পণ্যটি অব্যবহৃত ও মূল প্যাকেটে থাকতে হবে।

যেভাবে ফেরত দেবেন
১. {shop}-এ যোগাযোগ করে অর্ডার নম্বর জানান।
২. আমরা চাইলে সমস্যার ছবি পাঠান।
৩. পণ্যটি কীভাবে ফেরত পাঠাবেন, আমরা জানিয়ে দেব।

পণ্য হাতে পেয়ে যাচাই করার পর ৭ দিনের মধ্যে বদলে দেব বা টাকা ফেরত দেব। ভুল আমাদের হলে ফেরত পাঠানোর খরচ আমরা দেব।`,
  delivery: `চেকআউটে যে এলাকাগুলো বেছে নেওয়া যায়, আমরা সেখানে ডেলিভারি দিই। অর্ডার করার আগেই সেখানে ডেলিভারি খরচ দেখা যায়।

সাধারণত ঢাকার ভেতরে ১ থেকে ৩ দিন এবং ঢাকার বাইরে ৩ থেকে ৫ দিনে পণ্য পৌঁছে যায়। অর্ডার নিশ্চিত করতে আমরা আগে ফোন করতে পারি।

অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে “অর্ডার ট্র্যাক” পাতায় অর্ডারের অবস্থা দেখতে পারবেন।

পণ্য হাতে পেয়ে নগদ টাকায় দাম দেবেন।`,
  privacy: `অর্ডার করার সময় {shop} আপনার নাম, মোবাইল নম্বর ও ডেলিভারির ঠিকানা নেয়। অর্ডার নিশ্চিত করা, পৌঁছে দেওয়া, পরে সহায়তা করা এবং বিক্রির হিসাব রাখার জন্য এগুলো ব্যবহার করি।

যে ডেলিভারি সার্ভিস আপনার পণ্য পৌঁছে দেয়, তাদের আপনার নাম, নম্বর ও ঠিকানা দিই। আপনার তথ্য আমরা বিক্রি করি না।

আপনার কার্ট ও ভাষা মনে রাখতে এই ওয়েবসাইট কুকি ব্যবহার করে।

আপনার কী তথ্য আমাদের কাছে আছে জানতে, ঠিক করতে বা মুছতে চাইলে যোগাযোগ করুন। আইন অনুযায়ী যে বিক্রির হিসাব রাখতে হয়, তা রেখে দিতে হতে পারে।`,
  terms: `অর্ডার করলে আপনি এই শর্তগুলো মেনে নিচ্ছেন।

দাম ওয়েবসাইটে দেখানো মুদ্রায়। ভ্যাট থাকলে তা এবং ডেলিভারি খরচ চেকআউটে যোগ হয়, আর অর্ডার করার আগেই মোট টাকা দেখা যায়।

পণ্য স্টকে থাকলে তবেই অর্ডার দেওয়া সম্ভব। কোনো অর্ডার দিতে না পারলে আমরা জানিয়ে বাতিল করব।

সঠিক নাম, মোবাইল নম্বর ও ঠিকানা দিন। অর্ডার নিশ্চিত করা না গেলে আমরা তা বাতিল করতে পারি।

আমাদের ফেরত নীতি ও ডেলিভারি নীতি এই শর্তের অংশ।`,
};

const texts = { bn, en };

/** @returns The starting texts in the shop's language, with its name filled in. */
export function getStartingPolicies(lang: Language, shop: string): Policies {
  const { returns, delivery, privacy, terms } = texts[lang];
  const values = { shop };
  return {
    returns: fill(returns, values),
    delivery,
    privacy: fill(privacy, values),
    terms,
  };
}
