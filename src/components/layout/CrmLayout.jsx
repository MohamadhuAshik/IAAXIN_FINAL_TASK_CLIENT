import { useState } from 'react';
import {
  AppBar,
  Box,
  Breadcrumbs,
  Collapse,
  Divider,
  Drawer,
  IconButton,
  Link,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import ViewInArRoundedIcon from '@mui/icons-material/ViewInArRounded';

const DRAWER_EXPANDED = 232;
const DRAWER_COLLAPSED = 68;

const COMPLIANCE_NAV = [
  { id: 'compliance-calendar', label: 'Compliance Calendar', icon: <CalendarMonthOutlinedIcon fontSize="small" /> },
];

const SETTINGS_NAV = [
  { id: 'gst-settings', label: 'GST Settings', icon: <TuneOutlinedIcon fontSize="small" /> },
  { id: 'gstin-registry', label: 'GSTIN Registry', icon: <StorefrontOutlinedIcon fontSize="small" /> },
  { id: 'business-profile', label: 'Business Profile', icon: <BusinessOutlinedIcon fontSize="small" /> },
];

export function CrmLayout({
  activeRoute,
  onNavigate,
  breadcrumbSection = 'Settings',
  breadcrumbLabel,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [complianceOpen, setComplianceOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(true);

  const drawerWidth = collapsed ? DRAWER_COLLAPSED : DRAWER_EXPANDED;

  const handleGroupToggle = (isMobile, setter) => {
    if (!isMobile && collapsed) {
      setCollapsed(false);
      setter(true);
      return;
    }
    setter((prev) => !prev);
  };

  const renderSidebar = (isMobile = false) => {
    const mini = !isMobile && collapsed;

    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#161B2E',
          color: '#CBD5E1',
          overflowX: 'hidden',
        }}
      >
        {/* Brand + Hamburger in Left Sidebar */}
        <Box
          sx={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: mini ? 'center' : 'space-between',
            px: mini ? 1 : 2,
          }}
        >
          {!mini && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: 1.75,
                  bgcolor: 'rgba(99, 102, 241, 0.22)',
                  border: '1px solid rgba(129, 140, 248, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#A5B4FC',
                  flexShrink: 0,
                }}
              >
                <ViewInArRoundedIcon sx={{ fontSize: 17 }} />
              </Box>
              <Typography sx={{ fontWeight: 700, fontSize: '0.92rem', color: '#F8FAFC' }}>
                NDE GST
              </Typography>
            </Box>
          )}

          <Tooltip
            title={isMobile ? 'Close menu' : mini ? 'Expand sidebar' : 'Collapse sidebar'}
            placement="right"
          >
            <IconButton
              size="small"
              onClick={() => (isMobile ? setMobileOpen(false) : setCollapsed((c) => !c))}
              aria-label="Toggle sidebar"
              sx={{
                color: '#94A3B8',
                '&:hover': { color: '#FFFFFF', bgcolor: 'rgba(255,255,255,0.08)' },
              }}
            >
              {mini ? <MenuIcon fontSize="small" /> : <MenuOpenIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

        {/* Compliance + Settings Dropdowns */}
        <Box sx={{ flex: 1, px: mini ? 1 : 1.5, py: 1.75, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box>
            <Tooltip title={mini ? 'Compliance' : ''} placement="right">
              <ListItemButton
                onClick={() => handleGroupToggle(isMobile, setComplianceOpen)}
                sx={{
                  borderRadius: 1.75,
                  py: 0.9,
                  px: mini ? 0 : 1.5,
                  justifyContent: mini ? 'center' : 'space-between',
                  color: '#FFFFFF',
                  bgcolor: activeRoute === 'compliance-calendar' ? 'rgba(79, 70, 229, 0.28)' : 'rgba(255,255,255,0.04)',
                  border: activeRoute === 'compliance-calendar' ? '1px solid rgba(129, 140, 248, 0.3)' : '1px solid transparent',
                  '&:hover': { bgcolor: 'rgba(79, 70, 229, 0.32)' },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <EventNoteOutlinedIcon fontSize="small" sx={{ color: '#C7D2FE' }} />
                  {!mini && (
                    <Typography sx={{ fontSize: '0.83rem', fontWeight: 600 }}>
                      Compliance
                    </Typography>
                  )}
                </Box>
                {!mini &&
                  (complianceOpen ? (
                    <ExpandLessIcon fontSize="small" sx={{ color: '#C7D2FE' }} />
                  ) : (
                    <ExpandMoreIcon fontSize="small" sx={{ color: '#C7D2FE' }} />
                  ))}
              </ListItemButton>
            </Tooltip>

            <Collapse in={!mini && complianceOpen} timeout="auto" unmountOnExit>
              <List disablePadding sx={{ mt: 0.75, pl: 1, display: 'flex', flexDirection: 'column', gap: 0.4 }}>
                {COMPLIANCE_NAV.map((item) => {
                  const active = activeRoute === item.id;
                  return (
                    <ListItemButton
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileOpen(false);
                      }}
                      sx={{
                        borderRadius: 1.75,
                        py: 0.8,
                        px: 1.5,
                        color: active ? '#FFFFFF' : '#94A3B8',
                        bgcolor: active ? 'rgba(79, 70, 229, 0.35)' : 'transparent',
                        borderLeft: active ? '3px solid #818CF8' : '3px solid transparent',
                        '&:hover': {
                          bgcolor: active ? 'rgba(79, 70, 229, 0.42)' : 'rgba(255,255,255,0.06)',
                          color: '#FFFFFF',
                        },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 30, color: active ? '#C7D2FE' : 'inherit' }}>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: active ? 600 : 500, noWrap: true }}
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </Collapse>
          </Box>

          <Box>
            <Tooltip title={mini ? 'Settings' : ''} placement="right">
              <ListItemButton
                onClick={() => handleGroupToggle(isMobile, setSettingsOpen)}
                sx={{
                  borderRadius: 1.75,
                  py: 0.9,
                  px: mini ? 0 : 1.5,
                  justifyContent: mini ? 'center' : 'space-between',
                  color: '#FFFFFF',
                  bgcolor: activeRoute !== 'compliance-calendar' ? 'rgba(79, 70, 229, 0.28)' : 'rgba(255,255,255,0.04)',
                  border: activeRoute !== 'compliance-calendar' ? '1px solid rgba(129, 140, 248, 0.3)' : '1px solid transparent',
                  '&:hover': {
                    bgcolor: 'rgba(79, 70, 229, 0.38)',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <SettingsOutlinedIcon fontSize="small" sx={{ color: '#C7D2FE' }} />
                  {!mini && (
                    <Typography sx={{ fontSize: '0.83rem', fontWeight: 600 }}>
                      Settings
                    </Typography>
                  )}
                </Box>
                {!mini &&
                  (settingsOpen ? (
                    <ExpandLessIcon fontSize="small" sx={{ color: '#C7D2FE' }} />
                  ) : (
                    <ExpandMoreIcon fontSize="small" sx={{ color: '#C7D2FE' }} />
                  ))}
              </ListItemButton>
            </Tooltip>

            <Collapse in={!mini && settingsOpen} timeout="auto" unmountOnExit>
              <List
                disablePadding
                sx={{
                  mt: 0.75,
                  pl: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.4,
                }}
              >
                {SETTINGS_NAV.map((item) => {
                  const active = activeRoute === item.id;
                  return (
                    <ListItemButton
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileOpen(false);
                      }}
                      sx={{
                        borderRadius: 1.75,
                        py: 0.8,
                        px: 1.5,
                        color: active ? '#FFFFFF' : '#94A3B8',
                        bgcolor: active ? 'rgba(79, 70, 229, 0.35)' : 'transparent',
                        borderLeft: active ? '3px solid #818CF8' : '3px solid transparent',
                        '&:hover': {
                          bgcolor: active ? 'rgba(79, 70, 229, 0.42)' : 'rgba(255,255,255,0.06)',
                          color: '#FFFFFF',
                        },
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 30,
                          color: active ? '#C7D2FE' : 'inherit',
                        }}
                      >
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{
                          fontSize: '0.8rem',
                          fontWeight: active ? 600 : 500,
                          noWrap: true,
                        }}
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </Collapse>
          </Box>
        </Box>
      </Box>
    );
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_EXPANDED, border: 'none' },
        }}
      >
        {renderSidebar(true)}
      </Drawer>

      {/* Desktop Collapsible Sidebar */}
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: 'none', md: 'block' },
          width: drawerWidth,
          flexShrink: 0,
          transition: 'width 180ms ease',
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            border: 'none',
            transition: 'width 180ms ease',
            overflowX: 'hidden',
          },
        }}
      >
        {renderSidebar(false)}
      </Drawer>

      {/* Right Workspace */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            bgcolor: '#FFFFFF',
            color: 'text.primary',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Toolbar
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              minHeight: '56px !important',
              px: { xs: 1.5, sm: 3 },
            }}
          >
            <Box>
              <IconButton
                size="small"
                onClick={() => setMobileOpen(true)}
                sx={{ display: { md: 'none' }, color: 'text.secondary' }}
                aria-label="Open menu"
              >
                <MenuIcon fontSize="small" />
              </IconButton>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 26,
                  height: 26,
                  borderRadius: 1.5,
                  bgcolor: 'primary.light',
                  color: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ViewInArRoundedIcon sx={{ fontSize: 16 }} />
              </Box>
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  color: 'text.primary',
                  letterSpacing: '0.02em',
                }}
              >
                NDE GST
              </Typography>
            </Box>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flex: 1,
            px: { xs: 2, sm: 3 },
            py: { xs: 2, sm: 2.5 },
            maxWidth: 1240,
            width: '100%',
            mx: 'auto',
          }}
        >
          <Breadcrumbs sx={{ mb: 1.5, fontSize: '0.75rem' }}>
            <Link
              underline="hover"
              color="text.secondary"
              sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => onNavigate(breadcrumbSection === 'Compliance' ? 'compliance-calendar' : 'gst-settings')}
            >
              {breadcrumbSection === 'Compliance'
                ? <EventNoteOutlinedIcon sx={{ mr: 0.5, fontSize: 14 }} />
                : <SettingsOutlinedIcon sx={{ mr: 0.5, fontSize: 14 }} />}
              {breadcrumbSection}
            </Link>
            <Typography color="text.primary" sx={{ fontSize: '0.75rem', fontWeight: 600 }}>
              {breadcrumbLabel}
            </Typography>
          </Breadcrumbs>

          {children}
        </Box>
      </Box>
    </Box>
  );
}
