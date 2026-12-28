import { ReceivableDocument } from '../utils/receivables.util';
import { distributePayment } from './receivable-payment.service';

const doc = (folio: string, due_date: string, balance: number) => ({ folio, due_date, balance, date: '2026-12-01' }) as ReceivableDocument;

describe('distributePayment', () => {
  const documents = [doc('C', '2026-12-30', 50), doc('A', '2026-12-10', 100.1), doc('B', '2026-12-10', 20.2)];

  it('cubre primero lo que vence antes y deja parcial la última', () => {
    expect(distributePayment(documents, 130).map((part) => [part.document.folio, part.amount])).toEqual([
      ['A', 100.1],
      ['B', 20.2],
      ['C', 9.7],
    ]);
  });

  it('no deja renglones en cero', () => {
    expect(distributePayment(documents, 100.1)).toHaveLength(1);
  });
});
