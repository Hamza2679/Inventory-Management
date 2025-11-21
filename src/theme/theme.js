import { createTheme } from '@mui/material/styles';

const primaryColor = '#0CC7E8';

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: primaryColor,
      light: '#4DD4F0',
      dark: '#0AA5C0',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#6C757D',
      light: '#ADB5BD',
      dark: '#495057',
    },
    success: {
      main: '#10B981',
      light: '#34D399',
      dark: '#059669',
    },
    warning: {
      main: '#F59E0B',
      light: '#FBBF24',
      dark: '#D97706',
    },
    error: {
      main: '#EF4444',
      light: '#F87171',
      dark: '#DC2626',
    },
    info: {
      main: '#3B82F6',
      light: '#60A5FA',
      dark: '#2563EB',
    },
    background: {
      default: '#FAFBFC',
      paper: '#FFFFFF',
    },
    text: {
      primary: 'rgba(0, 0, 0, 0.87)',
      secondary: 'rgba(0, 0, 0, 0.60)',
      disabled: 'rgba(0, 0, 0, 0.38)',
    },
    grey: {
      50: '#F9FAFB',
      100: '#F3F4F6',
      200: '#E5E7EB',
      300: '#D1D5DB',
      400: '#9CA3AF',
      500: '#6B7280',
      600: '#4B5563',
      700: '#374151',
      800: '#1F2937',
      900: '#111827',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", "Inter", sans-serif',
    h1: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h2: {
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.3,
    },
    h3: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      lineHeight: 1.3,
    },
    h4: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      lineHeight: 1.4,
    },
    h5: {
      fontWeight: 600,
      lineHeight: 1.5,
    },
    h6: {
      fontWeight: 600,
      lineHeight: 1.5,
    },
    body1: {
      lineHeight: 1.6,
    },
    body2: {
      lineHeight: 1.5,
    },
    button: {
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          color: primaryColor,
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.08), 0px 2px 8px rgba(12, 199, 232, 0.1)',
          borderBottom: '1px solid rgba(12, 199, 232, 0.08)',
          backdropFilter: 'blur(10px)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.08), 0px 4px 12px rgba(12, 199, 232, 0.1)',
          borderRadius: 20,
          border: '1px solid rgba(12, 199, 232, 0.08)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.12), 0px 8px 24px rgba(12, 199, 232, 0.15)',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 12,
          padding: '12px 32px',
          fontWeight: 600,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        },
        contained: {
          background: `linear-gradient(135deg, ${primaryColor} 0%, #0AA5C0 100%)`,
          boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.3), 0px 4px 12px rgba(12, 199, 232, 0.2)',
          '&:hover': {
            background: `linear-gradient(135deg, #0AB8D4 0%, ${primaryColor} 100%)`,
            boxShadow: '0px 4px 16px rgba(12, 199, 232, 0.4), 0px 8px 24px rgba(12, 199, 232, 0.3)',
            transform: 'translateY(-2px)',
          },
          '&:active': {
            transform: 'translateY(0px)',
          },
        },
        outlined: {
          borderWidth: '2px',
          borderColor: primaryColor,
          color: primaryColor,
          '&:hover': {
            borderWidth: '2px',
            borderColor: primaryColor,
            backgroundColor: 'rgba(12, 199, 232, 0.08)',
            transform: 'translateY(-1px)',
            boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.2)',
          },
        },
        text: {
          color: primaryColor,
          '&:hover': {
            backgroundColor: 'rgba(12, 199, 232, 0.08)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: '#F8F9FA',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            '& fieldset': {
              border: '1px solid rgba(0, 0, 0, 0.08)',
            },
            '&:hover': {
              backgroundColor: '#FFFFFF',
              '& fieldset': {
                border: `1px solid rgba(12, 199, 232, 0.3)`,
              },
            },
            '&.Mui-focused': {
              backgroundColor: '#FFFFFF',
              boxShadow: `0px 0px 0px 3px rgba(12, 199, 232, 0.1)`,
              '& fieldset': {
                border: `2px solid ${primaryColor}`,
              },
            },
          },
          '& .MuiInputLabel-root': {
            color: 'rgba(0, 0, 0, 0.6)',
            '&.Mui-focused': {
              color: primaryColor,
            },
          },
        },
      },
    },
    MuiFloatingActionButton: {
      styleOverrides: {
        root: {
          background: `linear-gradient(135deg, ${primaryColor} 0%, #0AA5C0 100%)`,
          color: '#ffffff',
          boxShadow: '0px 4px 12px rgba(12, 199, 232, 0.3), 0px 8px 16px rgba(12, 199, 232, 0.2)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            background: `linear-gradient(135deg, #0AB8D4 0%, ${primaryColor} 100%)`,
            boxShadow: '0px 6px 16px rgba(12, 199, 232, 0.4), 0px 12px 24px rgba(12, 199, 232, 0.3)',
            transform: 'translateY(-2px)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
        elevation1: {
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.08), 0px 2px 8px rgba(12, 199, 232, 0.08)',
        },
        elevation2: {
          boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.08), 0px 4px 12px rgba(12, 199, 232, 0.1)',
        },
        elevation3: {
          boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.1), 0px 8px 16px rgba(12, 199, 232, 0.12)',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          margin: '4px 8px',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            backgroundColor: 'rgba(12, 199, 232, 0.08)',
            transform: 'translateX(4px)',
          },
          '&.Mui-selected': {
            background: `linear-gradient(135deg, ${primaryColor} 0%, #0AA5C0 100%)`,
            color: '#ffffff',
            '&:hover': {
              background: `linear-gradient(135deg, #0AB8D4 0%, ${primaryColor} 100%)`,
            },
            '& .MuiListItemIcon-root': {
              color: '#ffffff',
            },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 500,
          boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            transform: 'translateY(-1px)',
            boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        root: {
          '& .MuiBackdrop-root': {
            backdropFilter: 'blur(4px)',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
        paper: {
          borderRadius: 20,
          boxShadow: '0px 8px 32px rgba(0, 0, 0, 0.12), 0px 16px 48px rgba(12, 199, 232, 0.15)',
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            backgroundColor: 'rgba(12, 199, 232, 0.08)',
            transform: 'scale(1.1)',
          },
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: 'rgba(12, 199, 232, 0.12)',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.87)',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: '0.875rem',
          boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
        },
        arrow: {
          color: 'rgba(0, 0, 0, 0.87)',
        },
      },
    },
  },
});

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: primaryColor,
      light: '#4DD4F0',
      dark: '#0AA5C0',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#9CA3AF',
      light: '#D1D5DB',
      dark: '#6B7280',
    },
    success: {
      main: '#10B981',
      light: '#34D399',
      dark: '#059669',
    },
    warning: {
      main: '#F59E0B',
      light: '#FBBF24',
      dark: '#D97706',
    },
    error: {
      main: '#EF4444',
      light: '#F87171',
      dark: '#DC2626',
    },
    info: {
      main: '#3B82F6',
      light: '#60A5FA',
      dark: '#2563EB',
    },
    background: {
      default: '#0F0F0F',
      paper: '#1A1A1A',
    },
    text: {
      primary: 'rgba(255, 255, 255, 0.87)',
      secondary: 'rgba(255, 255, 255, 0.60)',
      disabled: 'rgba(255, 255, 255, 0.38)',
    },
    grey: {
      50: '#F9FAFB',
      100: '#F3F4F6',
      200: '#E5E7EB',
      300: '#D1D5DB',
      400: '#9CA3AF',
      500: '#6B7280',
      600: '#4B5563',
      700: '#374151',
      800: '#1F2937',
      900: '#111827',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", "Inter", sans-serif',
    h1: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h2: {
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.3,
    },
    h3: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      lineHeight: 1.3,
    },
    h4: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      lineHeight: 1.4,
    },
    h5: {
      fontWeight: 600,
      lineHeight: 1.5,
    },
    h6: {
      fontWeight: 600,
      lineHeight: 1.5,
    },
    body1: {
      lineHeight: 1.6,
    },
    body2: {
      lineHeight: 1.5,
    },
    button: {
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1A1A1A',
          color: primaryColor,
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.5), 0px 2px 8px rgba(12, 199, 232, 0.2)',
          borderBottom: '1px solid rgba(12, 199, 232, 0.2)',
          backdropFilter: 'blur(10px)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#1A1A1A',
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.5), 0px 4px 12px rgba(12, 199, 232, 0.2)',
          borderRadius: 20,
          border: '1px solid rgba(12, 199, 232, 0.2)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.6), 0px 8px 24px rgba(12, 199, 232, 0.3)',
            border: '1px solid rgba(12, 199, 232, 0.3)',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 12,
          padding: '12px 32px',
          fontWeight: 600,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        },
        contained: {
          background: `linear-gradient(135deg, ${primaryColor} 0%, #0AA5C0 100%)`,
          boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.4), 0px 4px 12px rgba(12, 199, 232, 0.3)',
          '&:hover': {
            background: `linear-gradient(135deg, #0AB8D4 0%, ${primaryColor} 100%)`,
            boxShadow: '0px 4px 16px rgba(12, 199, 232, 0.5), 0px 8px 24px rgba(12, 199, 232, 0.4)',
            transform: 'translateY(-2px)',
          },
          '&:active': {
            transform: 'translateY(0px)',
          },
        },
        outlined: {
          borderWidth: '2px',
          borderColor: primaryColor,
          color: primaryColor,
          '&:hover': {
            borderWidth: '2px',
            borderColor: primaryColor,
            backgroundColor: 'rgba(12, 199, 232, 0.15)',
            transform: 'translateY(-1px)',
            boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.3)',
          },
        },
        text: {
          color: primaryColor,
          '&:hover': {
            backgroundColor: 'rgba(12, 199, 232, 0.15)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: '#252525',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            '& fieldset': {
              border: '1px solid rgba(12, 199, 232, 0.2)',
            },
            '&:hover': {
              backgroundColor: '#2A2A2A',
              '& fieldset': {
                border: `1px solid rgba(12, 199, 232, 0.4)`,
              },
            },
            '&.Mui-focused': {
              backgroundColor: '#2A2A2A',
              boxShadow: `0px 0px 0px 3px rgba(12, 199, 232, 0.2)`,
              '& fieldset': {
                border: `2px solid ${primaryColor}`,
              },
            },
          },
          '& .MuiInputLabel-root': {
            color: 'rgba(255, 255, 255, 0.6)',
            '&.Mui-focused': {
              color: primaryColor,
            },
          },
        },
      },
    },
    MuiFloatingActionButton: {
      styleOverrides: {
        root: {
          background: `linear-gradient(135deg, ${primaryColor} 0%, #0AA5C0 100%)`,
          color: '#ffffff',
          boxShadow: '0px 4px 12px rgba(12, 199, 232, 0.4), 0px 8px 16px rgba(12, 199, 232, 0.3)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            background: `linear-gradient(135deg, #0AB8D4 0%, ${primaryColor} 100%)`,
            boxShadow: '0px 6px 16px rgba(12, 199, 232, 0.5), 0px 12px 24px rgba(12, 199, 232, 0.4)',
            transform: 'translateY(-2px)',
          },
        },
      },
    },
  },
});

