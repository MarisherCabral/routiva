// Numbers as printed on the Angeles City posted tricycle fare matrix.
const LINES = [['Public Transportation Regulatory Office (PTRO)', '0993 169 6052'], ['PNP Traffic Management Unit', '0960 307 1131'], ["Federation of Tricycle Operators' and Drivers' Associations", '0975 003 9141']];

export const Hotlines = () => (
  <div className="mt-6">
    <h3 className="font-bold">Overcharged or have a complaint?</h3>
    <ul className="mt-2 space-y-1 text-sm">
      {LINES.map(([who, number]) => <li key={number}>{who}: <a className="font-num font-bold text-primary underline" href={`tel:${number.replace(/ /g, '')}`}>{number}</a></li>)}
    </ul>
  </div>
);
