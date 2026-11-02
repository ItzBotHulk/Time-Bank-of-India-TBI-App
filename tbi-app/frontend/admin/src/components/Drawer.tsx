import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll, unlockBodyScroll } from '../utils/overlayManager';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  unitName?: string;
  avatar?: React.ReactNode;
  headerCustom?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
  maxWidth?: string;
  ariaLabel?: string;
  returnFocusRef?: React.RefObject<HTMLElement | null> | HTMLElement | null;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  unitName,
  avatar,
  headerCustom,
  headerRight,
  children,
  footer,
  width,
  maxWidth,
  ariaLabel,
  returnFocusRef,
}) => {
  const triggerRef = useRef<HTMLElement | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (document.activeElement instanceof HTMLElement) {
        triggerRef.current = document.activeElement;
      }
      lockBodyScroll();

      // Focus first focusable element inside drawer or the container
      const timer = setTimeout(() => {
        if (drawerRef.current) {
          const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          if (focusable.length > 0) {
            focusable[0].focus();
          } else {
            drawerRef.current.focus();
          }
        }
      }, 40);

      const handleGlobalKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      };
      window.addEventListener('keydown', handleGlobalKeyDown);

      return () => {
        clearTimeout(timer);
        window.removeEventListener('keydown', handleGlobalKeyDown);
        unlockBodyScroll();
        if (returnFocusRef) {
          if ('current' in returnFocusRef && returnFocusRef.current) {
            returnFocusRef.current.focus();
          } else if (returnFocusRef instanceof HTMLElement) {
            returnFocusRef.focus();
          }
        } else if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
          triggerRef.current.focus();
        }
      };
    }
  }, [isOpen, onClose, returnFocusRef]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      if (!drawerRef.current) return;
      const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable || focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first || document.activeElement === drawerRef.current) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <>
      <div
        className="drawer-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="profile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel || (typeof title === 'string' ? title : 'Detail Drawer')}
        ref={drawerRef}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        style={{
          width: width || 'min(560px, 100vw)',
          maxWidth: maxWidth || '100vw',
        }}>
        {headerCustom ? (
          headerCustom
        ) : (
          <div className="drawer-header">
            <div className="drawer-header-left">
              {avatar}
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
                  {title}
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                  {badge}
                  {unitName && (
                    <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      Unit: {unitName}
                    </span>
                  )}
                  {subtitle && (
                    <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      {subtitle}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              {headerRight}
              <button
                type="button"
                className="drawer-close-btn"
                onClick={onClose}
                aria-label="Close drawer"
                title="Close (Esc)">
                ✕
              </button>
            </div>
          </div>
        )}

        <div className="drawer-content">
          {children}
        </div>

        {footer && (
          <div className="drawer-actions-panel">
            {footer}
          </div>
        )}
      </div>
    </>,
    document.body
  );
};
