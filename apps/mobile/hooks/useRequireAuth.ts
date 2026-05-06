import { useState, useCallback } from 'react'
import { useAuthStore } from '@/store/auth.store'

interface UseRequireAuthReturn {
  /** Call this to protect any action. If logged in, runs callback immediately.
   *  If guest, shows the AuthPromptSheet. */
  requireAuth: (callback?: () => void, options?: RequireAuthOptions) => void
  /** Whether the auth sheet is currently showing */
  authSheetVisible: boolean
  /** Call this to dismiss the sheet */
  closeAuthSheet: () => void
  /** Pass these to AuthPromptSheet */
  authSheetProps: {
    visible: boolean
    onClose: () => void
    returnTo?: string
    action?: string
  }
}

interface RequireAuthOptions {
  returnTo?: string
  action?: string
}

export function useRequireAuth(): UseRequireAuthReturn {
  const { isAuthenticated } = useAuthStore()
  const [authSheetVisible, setAuthSheetVisible] = useState(false)
  const [sheetOptions, setSheetOptions] = useState<RequireAuthOptions>({})

  const requireAuth = useCallback(
    (callback?: () => void, options?: RequireAuthOptions) => {
      if (isAuthenticated) {
        callback?.()
      } else {
        setSheetOptions(options || {})
        setAuthSheetVisible(true)
        // Store the callback for after login — for now we show the sheet
        // After login, the returnTo param handles navigation
      }
    },
    [isAuthenticated]
  )

  const closeAuthSheet = useCallback(() => {
    setAuthSheetVisible(false)
  }, [])

  return {
    requireAuth,
    authSheetVisible,
    closeAuthSheet,
    authSheetProps: {
      visible: authSheetVisible,
      onClose: closeAuthSheet,
      returnTo: sheetOptions.returnTo,
      action: sheetOptions.action,
    },
  }
}
