export interface BankTemplate {
  id: string;
  name: string;
  dateCols: string[];
  descCols: string[];
  debitCols: string[];
  creditCols: string[];
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY';
}

export const BUILT_IN_TEMPLATES: BankTemplate[] = [
  {
    id: 'hdfc',
    name: 'HDFC',
    dateCols: ['Date'],
    descCols: ['Narration'],
    debitCols: ['Withdrawal Amt.', 'Debit Amount', 'WITHDRAWAL AMT'],
    creditCols: ['Deposit Amt.', 'Credit Amount', 'DEPOSIT AMT'],
    dateFormat: 'DD/MM/YYYY',
  },
  {
    id: 'sbi',
    name: 'SBI',
    dateCols: ['Txn Date', 'TXN DATE'],
    descCols: ['Description', 'DESCRIPTION'],
    debitCols: ['Debit', 'DEBIT'],
    creditCols: ['Credit', 'CREDIT'],
    dateFormat: 'DD/MM/YYYY',
  },
  {
    id: 'icici',
    name: 'ICICI',
    dateCols: ['Transaction Date', 'Value Date'],
    descCols: ['Description', 'Transaction Remarks'],
    debitCols: ['Debit', 'Withdrawal (Dr)'],
    creditCols: ['Credit', 'Deposit (Cr)'],
    dateFormat: 'DD/MM/YYYY',
  },
  {
    id: 'kotak',
    name: 'Kotak',
    dateCols: ['Tran Date', 'TRAN DATE'],
    descCols: ['Description', 'PARTICULARS'],
    debitCols: ['Debit', 'DR', 'Debit Amount'],
    creditCols: ['Credit', 'CR', 'Credit Amount'],
    dateFormat: 'DD/MM/YYYY',
  },
  {
    id: 'axis',
    name: 'Axis',
    dateCols: ['Tran Date', 'Transaction Date'],
    descCols: ['PARTICULARS', 'Narration', 'Transaction Remarks'],
    debitCols: ['DR', 'Debit'],
    creditCols: ['CR', 'Credit'],
    dateFormat: 'DD/MM/YYYY',
  },
];
