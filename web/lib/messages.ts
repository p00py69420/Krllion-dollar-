import 'server-only';
import type { Note } from './notify';
import type { OrderRow } from './orders';

const mnt = (n: number) => n.toLocaleString('en-US') + '₮';

/** Telegram to the owner when a customer taps "I've transferred". */
export function ownerClaimNote(o: OrderRow, templateName: string, hasShot: boolean, adminUrl: string): Note {
  const k = o.keepsake;
  const ks = k ? `\n+ Keepsake: ${k.product.name_en}, ${k.color?.name_en ?? ''}, "${k.names}", ${k.delivery.method === 'delivery' ? `delivery to ${k.delivery.district} ${k.delivery.khoroo}-р хороо` : 'pickup'}` : '';
  return {
    subject: `Хайрт: transfer claimed ${o.payment_code ?? o.code}`,
    text: [
      '💸 Хайрт: "Гүйлгээ хийсэн"',
      `Код: ${o.payment_code ?? '—'}  (${o.code})`,
      `Дүн: ${mnt(o.amount_mnt)}`,
      `${templateName}${ks}`,
      `${o.customer_name}, ${o.phone}`,
      hasShot ? 'Screenshot attached' : 'No screenshot',
      adminUrl
    ].join('\n')
  };
}

/** Email to the customer once the owner confirms the payment. Both languages, Mongolian first. */
export function customerPaidNote(o: Pick<OrderRow, 'code' | 'payment_code'>, orderUrl: string): Note {
  return {
    subject: `Хайрт: захидал тань бэлэн боллоо 🎉 / Your letter is ready`,
    text: [
      'Баяр хүргэе! Төлбөр тань баталгаажлаа. Захидлын QR код, холбоос, хэвлэх карт таны захиалгын хуудсанд бэлэн байна:',
      orderUrl,
      '',
      'Congratulations! Your payment is confirmed. The QR code, link and printable card are on your order page:',
      orderUrl,
      '',
      `Захиалга / Order: ${o.code}${o.payment_code ? ` · ${o.payment_code}` : ''}`
    ].join('\n')
  };
}

/** Email to the customer when the owner rejects the payment. */
export function customerRejectedNote(o: Pick<OrderRow, 'code' | 'payment_code'>, reason: string, orderUrl: string): Note {
  return {
    subject: `Хайрт: төлбөр баталгаажсангүй / Payment not confirmed`,
    text: [
      `Уучлаарай, бид таны төлбөрийг баталгаажуулж чадсангүй. Шалтгаан: ${reason}`,
      'Ноорог тань хадгалагдсан. Захиалгын хуудаснаас дахин захиалах, эсвэл Messenger-ээр бичээрэй:',
      orderUrl,
      '',
      `Sorry, we couldn't confirm your payment. Reason: ${reason}`,
      'Your draft is saved. Order again from your order page, or message us on Messenger:',
      orderUrl,
      '',
      `Захиалга / Order: ${o.code}${o.payment_code ? ` · ${o.payment_code}` : ''}`
    ].join('\n')
  };
}
