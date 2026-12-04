/**
 * What the shop's "Story sites" page sells. Edit the prices and delivery times here.
 * PLACEHOLDER PRICES — set your own before launch.
 */
export const STORY_TIERS = [
  {
    id: 'moment',
    price: 149000,
    days: 5,
    mn: { name: 'Агшин', points: ['5 хүртэлх дурсамж, 15 хүртэлх зураг', '3D бэлэг тэмдэг (бөгж, зүрх эсвэл сарнай)', 'Захидал, хөгжим, дууны эффект', 'Хувийн холбоос, QR карт'] },
    en: { name: 'Moment', points: ['Up to 5 memories and 15 photos', 'A 3D keepsake (ring, heart or rose)', 'A letter, music and sound effects', 'Private link and QR card'] }
  },
  {
    id: 'story',
    price: 249000,
    days: 7,
    featured: true,
    mn: { name: 'Түүх', points: ['10 хүртэлх дурсамж, 40 хүртэлх зураг', 'Кино хэсэг, од эрхэс эсвэл зурагт ширээ', 'Та хоёрын дуу эсвэл тусгай аялгуу', 'Нэг удаа засвар хийнэ'] },
    en: { name: 'Story', points: ['Up to 10 memories and 40 photos', 'Film reel, constellation or photo table', 'Your song, or a melody made for you', 'One round of changes'] }
  },
  {
    id: 'heirloom',
    price: 390000,
    days: 10,
    mn: { name: 'Өв', points: ['Дурсамж, зургийн тоо хязгааргүй', 'Видео бичлэг, дуут мессеж', 'Танай хоёрт зориулсан өнгө, үсгийн хэв', 'Хоёр удаа засвар, 3 жил хадгална'] },
    en: { name: 'Heirloom', points: ['Unlimited memories and photos', 'Video clips and voice notes', 'Colours and lettering made just for you', 'Two rounds of changes, hosted for 3 years'] }
  }
];
