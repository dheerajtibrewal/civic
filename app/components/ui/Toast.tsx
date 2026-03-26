'use client'

import React, { useEffect, useState } from 'react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastMessage {
  id: string
  message: string
  type: ToastType
  duration?: number
}

interface ToastProps {
  toast: ToastMessage
  onClose: (id: string) => void
}

const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => onClose(toast.id), toast.duration || 3000)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  const bgColor = {
    success: 'bg-secondary-container',
    error: 'bg-error-container',
    info: 'bg-primary-container',
    warning: 'bg-tertiary-container',
  }[toast.type]

  const textColor = {
    success: 'text-on-secondary-container',
    error: 'text-on-error-container',
    info: 'text-on-primary-container',
    warning: 'text-on-tertiary-container',
  }[toast.type]

  const icon = {
    success: '✓',
    error: '✕',
    info: 'ℹ',
    warning: '⚠',
  }[toast.type]

  return (
    <div
      className={`animate-in fade-in slide-in-from-bottom-4 duration-300 ${bgColor} ${textColor} px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 max-w-md`}
      role="alert"
    >
      <span className="text-lg font-bold">{icon}</span>
      <p className="text-sm font-medium">{toast.message}</p>
    </div>
  )
}

export default Toast
