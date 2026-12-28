// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.tsx';
import { FORMAT_DISCLAIMER, MCA_MASTER_DATA_URL, NOTICES } from '../src/data/messages.ts';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('CIN and LLPIN checker UI', () => {
  it('renders empty state, Format check only badge, privacy line, disclaimer, and MCA link on initial load', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /CIN and LLPIN checker/i })).toBeInTheDocument();
    expect(screen.getByText('Format check only')).toBeInTheDocument();
    expect(screen.queryByText(/MCA Format Rules/i)).not.toBeInTheDocument();
    expect(screen.getByText('Your numbers never leave your browser.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Paste CINs or LLPINs/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check numbers' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try examples' })).toBeInTheDocument();
    expect(screen.getByText(FORMAT_DISCLAIMER)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /MCA Master Data/i })).toHaveAttribute(
      'href',
      MCA_MASTER_DATA_URL,
    );
  });

  it('uses natural singular and plural phrasing for passing format checks', () => {
    render(<App />);

    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i);
    fireEvent.change(textarea, { target: { value: 'L17110MH1973PLC019786' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));

    expect(
      screen.getByText(/1 number passes the format check\./i),
    ).toBeInTheDocument();

    fireEvent.change(textarea, {
      target: { value: 'L17110MH1973PLC019786\nU62099DC2026PTC469498' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));

    expect(
      screen.getByText(/All 2 numbers pass the format check\./i),
    ).toBeInTheDocument();
  });

  it('shows calm hint instead of error wall when checking empty input', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));
    expect(screen.getByText(NOTICES.emptyInput)).toBeInTheDocument();
  });

  it('populates and checks examples with segment highlights, expanded faults, and filters', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Try examples' }));

    expect(screen.getByRole('button', { name: /All\s*5/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Valid\s*3/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Check\s*1/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Invalid\s*1/i })).toBeInTheDocument();

    // Invalid (2O23 typo) and Check (L + PTC) are expanded by default; Valid cards start collapsed
    expect(
      screen.getByText(/Positions 9-12 should be a year, but contain the letter O/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Position 1 is L \(Listed\), but positions 13-15 are PTC/i),
    ).toBeInTheDocument();

    // Segment strip marks faulty segment with accessible label
    expect(
      screen.getByLabelText('Year, position 9–12, value 2O23, error'),
    ).toBeInTheDocument();

    // Filter to Valid only
    fireEvent.click(screen.getByRole('button', { name: /Valid\s*3/i }));
    expect(screen.getByText('L17110MH1973PLC019786')).toBeInTheDocument();
    expect(screen.queryByText('L17110MH1973PTC019786')).not.toBeInTheDocument();
    expect(screen.queryByText('L17110MH2O23PLC019786')).not.toBeInTheDocument();

    // Filter to Check only
    fireEvent.click(screen.getByRole('button', { name: /Check\s*1/i }));
    expect(screen.getByText('L17110MH1973PTC019786')).toBeInTheDocument();
    expect(screen.queryByText('L17110MH1973PLC019786')).not.toBeInTheDocument();
    expect(screen.queryByText('L17110MH2O23PLC019786')).not.toBeInTheDocument();

    // Filter to Invalid only
    fireEvent.click(screen.getByRole('button', { name: /Invalid\s*1/i }));
    expect(screen.getByText('L17110MH2O23PLC019786')).toBeInTheDocument();
    expect(screen.queryByText('L17110MH1973PLC019786')).not.toBeInTheDocument();
    expect(screen.queryByText('L17110MH1973PTC019786')).not.toBeInTheDocument();

    // Filter back to All
    fireEvent.click(screen.getByRole('button', { name: /All\s*5/i }));
    expect(screen.getByText('L17110MH1973PLC019786')).toBeInTheDocument();
    expect(screen.getByText('L17110MH1973PTC019786')).toBeInTheDocument();
    expect(screen.getByText('L17110MH2O23PLC019786')).toBeInTheDocument();
  });

  it('shows stale notice when textarea is edited after checking', () => {
    render(<App />);

    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i);
    fireEvent.change(textarea, { target: { value: 'L17110MH1973PLC019786' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));

    expect(screen.queryByText(NOTICES.staleInput)).not.toBeInTheDocument();

    fireEvent.change(textarea, { target: { value: 'L17110MH1973PLC019786\nAAB-1234' } });
    expect(screen.getByText(NOTICES.staleInput)).toBeInTheDocument();
  });

  it('renders XSS payload strictly as plain text without creating HTML elements', () => {
    render(<App />);

    const payload = '<img src=x onerror=alert(1)>';
    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i);
    fireEvent.change(textarea, { target: { value: payload } });
    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));

    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByText('<IMGSRC=XONERROR=ALERT(1)>')).toBeInTheDocument();
    expect(screen.getAllByText(payload).length).toBeGreaterThanOrEqual(2);
  });

  it('paginates 100+ rows with Show more and handles empty filter matches', { timeout: 15000 }, () => {
    render(<App />);

    const lines = Array.from({ length: 125 }, () => 'L17110MH1973PLC019786').join('\n');
    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i);
    fireEvent.change(textarea, { target: { value: lines } });
    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));

    expect(screen.getAllByText(/124 duplicates/i).length).toBeGreaterThanOrEqual(1);

    const showMoreBtn = screen.getByRole('button', { name: /Show 25 more \(25 remaining\)/i });
    expect(showMoreBtn).toBeInTheDocument();

    const resultsSection = screen.getByRole('region', { name: 'Validation results' });
    expect(resultsSection.querySelectorAll('article')).toHaveLength(100);

    fireEvent.click(showMoreBtn);
    expect(resultsSection.querySelectorAll('article')).toHaveLength(125);

    // Zero-match filter state (0 Invalid items)
    fireEvent.click(screen.getByRole('button', { name: /Invalid\s*0/i }));
    expect(screen.getByText(/No invalid entries in this batch\./i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show all \(125\)/i }));
    expect(
      screen.getByRole('region', { name: 'Validation results' }).querySelectorAll('article'),
    ).toHaveLength(100);
  });

  it('surfaces cap notice when over 10,000 entries are pasted', { timeout: 15000 }, () => {
    render(<App />);

    const lines = Array.from({ length: 10005 }, () => 'AAB-1234').join('\n');
    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i);
    fireEvent.change(textarea, { target: { value: lines } });
    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));

    expect(
      screen.getByText(/Processed the first 10,000 of 10,005 entries/i),
    ).toBeInTheDocument();
  });

  it('renders LLPIN segment strip with visible non-applicable fields notice and exports safe CSV', async () => {
    render(<App />);

    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i);
    fireEvent.change(textarea, { target: { value: 'AAB-1234\nAAB-123O\n=1+1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check numbers' }));

    expect(screen.getAllByLabelText('Prefix, position 1–3, value AAB')).toHaveLength(2);
    expect(
      screen.getByLabelText('Serial, position 5–8, value 123O, error'),
    ).toBeInTheDocument();

    // Directly visible on the LLPIN card without needing to expand Details
    expect(
      screen.getAllByText(/Listed, state, year, and type are not applicable \(not in an LLPIN\)\./i),
    ).toHaveLength(2);

    // Export CSV and inspect Blob content
    let capturedBlob: Blob | null = null;
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockImplementation((obj: Blob | MediaSource) => {
        if (obj instanceof Blob) {
          capturedBlob = obj;
        }
        return 'blob:mock-csv';
      });
    const revokeObjectUrlSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    fireEvent.click(screen.getByRole('button', { name: /Export CSV \(3\)/i }));

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-csv');
    expect(capturedBlob).not.toBeNull();

    const csvText = await capturedBlob!.text();
    expect(csvText).toContain('#,Input,Normalized,Kind,Verdict,Summary,Listing,NIC,State,Year,Type,Registration No,Issues');
    expect(csvText).toContain('AAB-1234');
    expect(csvText).toContain("'=1+1");
  });
});
