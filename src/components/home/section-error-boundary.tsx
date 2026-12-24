'use client';

import React from 'react';

interface SectionErrorBoundaryProps {
  title?: string;
  children: React.ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

/**
 * Local Error Boundary isolating individual Homepage blocks so an unexpected runtime
 * failure inside one section never crashes the entire Homepage.
 */
export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[HomeSectionErrorBoundary]', error);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-500 text-[22px]">
              warning
            </span>
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                {this.props.title || 'Không thể hiển thị mục này'}
              </p>
              <p className="text-xs text-[#475569] dark:text-[#b4a9c7]">
                Đã xảy ra sự cố cục bộ. Bạn có thể tải lại riêng phần này.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            Thử tải lại
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
