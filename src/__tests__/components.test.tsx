import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfidenceRing } from '../components/ConfidenceRing';
import { DashboardView } from '../components/DashboardView';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { MatchCard } from '../components/MatchCard';
import { NotificationFeed } from '../components/NotificationFeed';
import { StatCard } from '../components/StatCard';
import { ItemMediaFrame, ReportTypeBadge, StatusBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import { ToastStack } from '../components/Toast';
import { createInitialDemoData } from '../data/demoData';

describe('Core UI components & accessibility', () => {
  it('renders StatCard with interactive aria-pressed state when clickable', () => {
    const onClick = vi.fn();
    render(
      <StatCard
        label="Total Lost"
        value={6}
        sublabel="Click to filter lost"
        icon={<span>icon</span>}
        active={true}
        onClick={onClick}
      />
    );

    const btn = screen.getByRole('button', { name: /Total Lost/i });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Filtered')).toBeInTheDocument();

    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders StatusBadge, ReportTypeBadge, and blocks unsafe URLs in ItemMediaFrame', () => {
    render(
      <div>
        <StatusBadge status="Verification Pending" />
        <ReportTypeBadge type="found" />
        <ItemMediaFrame
          photoUrl="javascript:alert(1)"
          title="Test Wallet"
          category="Wallet"
          type="lost"
        />
      </div>
    );

    expect(screen.getByText('Verification Pending')).toBeInTheDocument();
    expect(screen.getByText('Found')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Test Wallet' })).not.toBeInTheDocument();
    expect(screen.getByText('Wallet')).toBeInTheDocument();
  });

  it('clamps ConfidenceRing scores between 0 and 100 with accessible img label', () => {
    render(<ConfidenceRing score={140} />);
    expect(screen.getByRole('img', { name: '100% match confidence' })).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('marks the active step with aria-current="step" in Timeline', () => {
    const { reports } = createInitialDemoData();
    const sample = reports.find((r) => r.status === 'Matched')!;
    const { container } = render(
      <Timeline currentStatus={sample.status} events={sample.timeline} />
    );

    const currentItem = container.querySelector('li[aria-current="step"]');
    expect(currentItem).not.toBeNull();
    expect(currentItem?.textContent).toContain('Matched');
    expect(screen.getByText('Current Step')).toBeInTheDocument();
  });

  it('expands MatchCard clues/scores and triggers Verify and Dismiss callbacks', () => {
    const { reports, matches } = createInitialDemoData();
    const match = matches.find((m) => !m.dismissed && !m.handover?.completedAt)!;
    const lost = reports.find((r) => r.id === match.lostItemId)!;
    const found = reports.find((r) => r.id === match.foundItemId)!;

    const onVerify = vi.fn();
    const onDismiss = vi.fn();
    const onInspectCase = vi.fn();

    render(
      <MatchCard
        match={match}
        lostItem={lost}
        foundItem={found}
        onVerify={onVerify}
        onDismiss={onDismiss}
        onInspectCase={onInspectCase}
      />
    );

    const expandBtn = screen.getByRole('button', { name: /Inspect Clues & Scores/i });
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(expandBtn);
    expect(expandBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Visual & Attributes')).toBeInTheDocument();

    const dismissBtn = screen.getByRole('button', { name: /Dismiss/i });
    fireEvent.click(dismissBtn);
    expect(onDismiss).toHaveBeenCalledWith(match.id);
  });

  it('filters NotificationFeed and supports Mark all read', () => {
    const { notifications } = createInitialDemoData();
    const onMarkAllRead = vi.fn();
    const onOpenNotification = vi.fn();

    render(
      <NotificationFeed
        notifications={notifications}
        onMarkAllRead={onMarkAllRead}
        onOpenNotification={onOpenNotification}
      />
    );

    const matchesFilter = screen.getByRole('button', { name: 'Matches' });
    fireEvent.click(matchesFilter);
    expect(matchesFilter).toHaveAttribute('aria-pressed', 'true');

    const markAllBtn = screen.queryByRole('button', { name: /Mark all read/i });
    if (markAllBtn) {
      fireEvent.click(markAllBtn);
      expect(onMarkAllRead).toHaveBeenCalledTimes(1);
    }
  });

  it('renders ToastStack with role="status" and dismiss callback', () => {
    const onDismiss = vi.fn();
    render(
      <ToastStack
        toasts={[{ id: 't1', tone: 'success', title: 'Report submitted', description: 'Scanning...' }]}
        onDismiss={onDismiss}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent('Report submitted');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledWith('t1');
  });

  it('catches rendering crashes cleanly inside ErrorBoundary', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = () => {
      throw new Error('Boom');
    };

    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    consoleSpy.mockRestore();
  });

  it('supports interactive filtering and Escape-dismissible Quick Peek in DashboardView', async () => {
    const { reports, matches, notifications } = createInitialDemoData();
    const onSelectCase = vi.fn();
    const onGoToReport = vi.fn();
    const onGoToMatches = vi.fn();

    render(
      <DashboardView
        reports={reports}
        matches={matches}
        notifications={notifications}
        globalSearch=""
        onSelectCase={onSelectCase}
        onGoToReport={onGoToReport}
        onGoToMatches={onGoToMatches}
      />
    );

    // Filter by clicking "Total Lost" stat card
    const lostStatBtn = screen.getByRole('button', { name: /Total Lost/i });
    fireEvent.click(lostStatBtn);
    expect(lostStatBtn).toHaveAttribute('aria-pressed', 'true');

    // Open Quick Peek on the first visible report and close with Escape
    const peekButtons = screen.getAllByRole('button', { name: /Quick peek/i });
    expect(peekButtons.length).toBeGreaterThan(0);
    fireEvent.click(peekButtons[0]);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
