/**
 * Utility to identify automated attack, raid, bomb, and steal messages
 * so they are never sent or displayed in player chat.
 */
export const isAttackChatMessage = (
  senderOrMsg?: string | { sender?: string; userName?: string; text?: string; message?: string },
  textInput?: string
): boolean => {
  let sender = '';
  let text = '';

  if (typeof senderOrMsg === 'object' && senderOrMsg !== null) {
    sender = String(senderOrMsg.sender || senderOrMsg.userName || '');
    text = String(senderOrMsg.text || senderOrMsg.message || '');
  } else {
    sender = String(senderOrMsg || '');
    text = String(textInput || '');
  }

  const s = sender.toLowerCase().trim();
  const t = text.toLowerCase().trim();

  // Attack senders
  const attackSenders = [
    'القوات الصاروخية',
    'رسالة التفجير',
    'قنبلة الموت الأسود',
    'السارق',
    'وحش القبيلة',
    'هجوم',
    'غارة',
    'قصف',
  ];

  if (attackSenders.some((as) => s.includes(as.toLowerCase()))) {
    return true;
  }

  // Attack content keywords
  const attackKeywords = [
    'صاروخ صغير',
    'صاروخ متوسط',
    'صاروخ كبير',
    'قصف القبطان',
    'أطلق القبطان',
    'رسالة التفجير',
    'رسالة تفجير موجهة',
    'قنبلة الموت الأسود',
    'عملية التسلل وسرقة السمك',
    'استولى القبطان',
    'من أسطول القبطان',
    'هاجم وحش القبيلة',
    'غارة بحرية',
    'هجوم بحري',
    'ودمر خلفية الميناء',
    'لتدمير الميناء',
    'طاقة جميع سفنه',
    'طاقة كل سفينة',
  ];

  return attackKeywords.some((kw) => t.includes(kw.toLowerCase()));
};

/**
 * Utility to identify tribe chat messages so they never appear in General Chat.
 */
export const isTribeChatMessage = (
  senderOrMsg?: string | { sender?: string; userName?: string; channel?: string },
  channelInput?: string
): boolean => {
  let sender = '';
  let channel = String(channelInput || '');

  if (typeof senderOrMsg === 'object' && senderOrMsg !== null) {
    sender = String(senderOrMsg.sender || senderOrMsg.userName || '');
    if (!channel && senderOrMsg.channel) {
      channel = String(senderOrMsg.channel);
    }
  } else {
    sender = String(senderOrMsg || '');
  }

  const ch = channel.trim().toLowerCase();
  if (ch === 'tribe' || ch.startsWith('tribe_')) {
    return true;
  }

  const s = sender.trim();
  if (/^قبيلة\s*\[/.test(s)) {
    return true;
  }

  return false;
};

/**
 * Builds a deterministic Supabase `chats.channel` identifier for a private 1-to-1
 * conversation between two real authenticated player UIDs.
 */
export const buildPrivateChannel = (uidA: string, uidB: string): string => {
  const a = String(uidA || '').trim();
  const b = String(uidB || '').trim();
  if (!a || !b || a === b) return '';
  const [first, second] = [a, b].sort();
  return `dm_${first}__${second}`;
};

/**
 * Parses a `dm_<uidA>__<uidB>` channel string into its two participant UIDs.
 * Returns null if the channel is not a valid private DM channel.
 */
export const parsePrivateChannel = (channel?: string | null): [string, string] | null => {
  if (!channel || typeof channel !== 'string' || !channel.startsWith('dm_')) return null;
  const body = channel.slice(3);
  const parts = body.split('__');
  if (parts.length !== 2) return null;
  const [uidA, uidB] = parts;
  if (!uidA || !uidB || uidA === uidB) return null;
  return [uidA, uidB];
};

