export const formatDate = (date, format = 'YYYY-MM-DD') => {
  if (!date) return '';
  
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  
  switch (format) {
    case 'YYYY-MM-DD':
      return `${year}-${month}-${day}`;
    case 'DD/MM/YYYY':
      return `${day}/${month}/${year}`;
    case 'MM/DD/YYYY':
      return `${month}/${day}/${year}`;
    default:
      return `${year}-${month}-${day}`;
  }
};

export const getCurrentDate = () => {
  return formatDate(new Date());
};

const MONTH_NAMES = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];

export const parseOCRDateToYYYYMMDD = dateString => {
  if (!dateString || typeof dateString !== 'string') return '';
  const s = dateString.trim();
  if (!s) return '';

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (iso) {
    const [, y, m, d] = iso;
    if (parseInt(m, 10) >= 1 && parseInt(m, 10) <= 12 && parseInt(d, 10) >= 1 && parseInt(d, 10) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  const numeric = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(s);
  if (numeric) {
    const [, a, b, y] = numeric;
    const n1 = parseInt(a, 10);
    const n2 = parseInt(b, 10);
    if (n1 >= 1 && n1 <= 31 && n2 >= 1 && n2 <= 12) {
      const dd = a.padStart(2, '0');
      const mm = b.padStart(2, '0');
      return `${y}-${mm}-${dd}`;
    }
    if (n1 >= 1 && n1 <= 12 && n2 >= 1 && n2 <= 31) {
      const mm = a.padStart(2, '0');
      const dd = b.padStart(2, '0');
      return `${y}-${mm}-${dd}`;
    }
  }

  const monthsMatch = s.match(/(\d{1,2})[.\s,]+([a-z]{3,})[a-z]*[.\s,]+(\d{4})/i)
    || s.match(/([a-z]{3,})[a-z]*[.\s]+(\d{1,2})[.\s,]+(\d{4})/i);
  if (monthsMatch) {
    let day, monthStr, year;
    if (monthsMatch[0].match(/^\d/)) {
      [, day, monthStr, year] = monthsMatch;
    } else {
      [, monthStr, day, year] = monthsMatch;
    }
    const mi = MONTH_NAMES.findIndex(m => monthStr.toLowerCase().startsWith(m));
    if (mi >= 0) {
      const mm = String(mi + 1).padStart(2, '0');
      const dd = String(parseInt(day, 10)).padStart(2, '0');
      if (parseInt(dd, 10) >= 1 && parseInt(dd, 10) <= 31) {
        return `${year}-${mm}-${dd}`;
      }
    }
  }

  return s;
};
