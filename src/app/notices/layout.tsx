import React from 'react';
import SubPageBanner from '@/components/SubPageBanner';
import TabNavigation from '@/components/TabNavigation';

const noticeTabs = [
  { label: '인사말', href: '/intro/greeting' },
  { label: '업무분야', href: '/intro/business' },
  { label: '오시는 길', href: '/intro/map' },
  { label: '공지사항', href: '/notices' },
];

export default function NoticesLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="pt-0 min-h-screen bg-[var(--background)]">
      <SubPageBanner
        title="공지사항 및 소식"
        subtitle="All About 회생·파산의 새로운 소식과 법원 일정·운영 안내를 전해드립니다."
        backgroundImage="/images/intro_banner.png"
      />

      <TabNavigation tabs={noticeTabs} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-20">
        {children}
      </div>
    </main>
  );
}
