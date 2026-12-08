import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PermissionTreeView } from '@/features/permission-management/ui/permission-tree-view';
import type { PermissionTreeCategory } from '@/features/permission-management/model/permission-tree';
import { formatUzDate, formatUzDateTime } from '@/shared/lib/format';

describe('Visual audit regressions', () => {
  it('nested lesson ArrowDown moves to the next lesson once', () => {
    const categories: PermissionTreeCategory[] = [
      {
        id: 'category',
        title: 'Category',
        status: 'PUBLISHED',
        sortOrder: 0,
        lessons: ['First', 'Second'].map((title, i) => ({
          id: String(i),
          categoryId: 'category',
          title,
          status: 'PUBLISHED',
          processingStatus: 'READY',
          durationSeconds: 10,
          sortOrder: i,
        })),
      },
    ];
    render(
      <PermissionTreeView
        categories={categories}
        access={{ version: 0, accessMode: 'SELECTED', categoryIds: [], lessonIds: [] }}
        searchQuery=""
        expandedCategoryIds={new Set(['category'])}
        onToggleExpand={vi.fn()}
        onToggleGlobal={vi.fn()}
        onToggleCategory={vi.fn()}
        onToggleLesson={vi.fn()}
      />,
    );
    const first = screen.getByText('First').closest('[role="treeitem"]') as HTMLElement;
    const second = screen.getByText('Second').closest('[role="treeitem"]') as HTMLElement;
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(second).toHaveFocus();
  });
  it('formats Uzbek month names and Tashkent dates without ICU M12 fallbacks', () => {
    expect(formatUzDate('2026-12-07T20:30:00Z')).toBe('08-dekabr 2026');
    expect(formatUzDateTime('2026-12-07T20:30:00Z')).toBe('08-dekabr 2026, 01:30');
    expect(formatUzDate('invalid')).toBe('—');
  });
});
