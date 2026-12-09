'use client';

import { useEffect } from 'react';

export function useNavInteractions() {
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 960px)');
    const scrim = document.querySelector('.nav-scrim');
    const accWrap = document.querySelector('.action-account-wrap');
    const acc = accWrap?.querySelector('.action-account');
    const accDrop = accWrap?.querySelector('.account-dropdown');
    const langWrap = document.querySelector('.action-lang-wrap');
    const lang = langWrap?.querySelector('.action-lang');
    const langDrop = langWrap?.querySelector('.lang-dropdown');

    const panels = [accDrop, langDrop].filter(Boolean) as Element[];

    function closeAll() {
      panels.forEach((p) => p.classList.remove('is-open'));
      scrim?.classList.remove('is-visible');
      document.body.classList.remove('nav-locked');
    }

    function open(panel: Element) {
      panels.forEach((p) => {
        if (p !== panel) p.classList.remove('is-open');
      });
      panel.classList.add('is-open');
      scrim?.classList.add('is-visible');
      document.body.classList.add('nav-locked');
    }

    function toggle(panel: Element) {
      if (panel.classList.contains('is-open')) closeAll();
      else open(panel);
    }

    const onAccClick = (e: Event) => {
      if (mq.matches) {
        e.preventDefault();
        if (accDrop) toggle(accDrop);
      }
    };

    const onLangClick = (e: Event) => {
      if (mq.matches) {
        e.preventDefault();
        if (langDrop) toggle(langDrop);
      }
    };

    const onScrimClick = () => closeAll();

    const onPanelClick = (e: Event) => {
      const target = e.target as Element;
      if (target.closest('a, button')) closeAll();
    };

    const onMqChange = () => {
      if (!mq.matches) closeAll();
    };

    acc?.addEventListener('click', onAccClick);
    lang?.addEventListener('click', onLangClick);
    scrim?.addEventListener('click', onScrimClick);
    panels.forEach((p) => p.addEventListener('click', onPanelClick));
    mq.addEventListener('change', onMqChange);

    const footerCols = Array.from(document.querySelectorAll('.footer-col'));
    const footerMq = window.matchMedia('(max-width: 640px)');

    const onFooterTitleClick = (e: Event) => {
      if (!footerMq.matches) return;
      const title = e.currentTarget as Element;
      const col = title.closest('.footer-col');
      col?.classList.toggle('is-open');
    };

    const onFooterMqChange = () => {
      if (!footerMq.matches) {
        footerCols.forEach((col) => col.classList.remove('is-open'));
      }
    };

    footerCols.forEach((col) => {
      const title = col.querySelector('.footer-heading');
      title?.addEventListener('click', onFooterTitleClick);
    });
    footerMq.addEventListener('change', onFooterMqChange);

    return () => {
      acc?.removeEventListener('click', onAccClick);
      lang?.removeEventListener('click', onLangClick);
      scrim?.removeEventListener('click', onScrimClick);
      panels.forEach((p) => p.removeEventListener('click', onPanelClick));
      mq.removeEventListener('change', onMqChange);
      footerCols.forEach((col) => {
        const title = col.querySelector('.footer-heading');
        title?.removeEventListener('click', onFooterTitleClick);
      });
      footerMq.removeEventListener('change', onFooterMqChange);
    };
  }, []);
}
