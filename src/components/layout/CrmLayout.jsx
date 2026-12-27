import { useState } from 'react';
import {
  AppBar,
  Badge,
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Collapse,
  Divider,
  Drawer,
  IconButton,
  Link,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CompareArrowsOutlinedIcon from '@mui/icons-material/CompareArrowsOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import ViewInArRoundedIcon from '@mui/icons-material/ViewInArRounded';
import { useMarkAllNotificationsRead, useNotifications } from '../../hooks/useNotifications.js';

const DRAWER_EXPANDED = 232;
const DRAWER_COLLAPSED = 68;

const PRIMARY_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" /> },
  { id: 'documents', label: 'GST Documents', icon: <ReceiptLongOutlinedIcon fontSize="small" /> },
  { id: 'ewb-tracker', label: 'e-Waybill Tracker', icon: <TimelineOutlinedIcon fontSize="small" /> },
  { id: 'transporters', label: 'Transporters', icon: <LocalShippingOutlinedIcon fontSize="small" /> },
  { id: 'month-end', label: 'Month-End Close', icon: <RocketLaunchOutlinedIcon fontSize="small" /> },
  { id: 'approvals', label: 'Approvals Queue', icon: <FactCheckOutlinedIcon fontSize="small" /> },
  { id: 'gst-challans', label: 'GST Challans', icon: <AccountBalanceOutlinedIcon fontSize="small" /> },
  { id: 'compliance-calendar', label: 'Compliance Calendar', icon: <CalendarMonthOutlinedIcon fontSize="small" /> },
  { id: 'return-automation', label: 'GSTR-2B & 3B Studio', icon: <AutoAwesomeOutlinedIcon fontSize="small" /> },
  { id: 'itc-management', label: 'ITC Management', icon: <AccountBalanceWalletOutlinedIcon fontSize="small" /> },
  { id: 'return-history', label: 'Return History', icon: <HistoryOutlinedIcon fontSize="small" /> },
  { id: 'gstr1-vs-3b', label: 'GSTR-1 vs 3B', icon: <CompareArrowsOutlinedIcon fontSize="small" /> },
  { id: 'duplicate-invoices', label: 'Duplicate Purchases', icon: <ContentCopyOutlinedIcon fontSize="small" /> },
  { id: 'reports', label: 'GST Reports', icon: <AssessmentOutlinedIcon fontSize="small" /> },
  { id: 'gst-notices', label: 'GST Notices', icon: <GavelOutlinedIcon fontSize="small" /> },
  { id: 'gst-notice-guide', label: 'Notice Types Guide', icon: <MenuBookOutlinedIcon fontSize="small" /> },
  { id: 'notifications', label: 'Notification Centre', icon: <NotificationsNoneOutlinedIcon fontSize="small" /> },
];

const SETTINGS_NAV = [
  { id: 'gst-settings', label: 'GST Settings', icon: <TuneOutlinedIcon fontSize="small" /> },
  { id: 'gstin-registry', label: 'GSTIN Registry', icon: <StorefrontOutlinedIcon fontSize="small" /> },
  { id: 'business-profile', label: 'Business Profile', icon: <BusinessOutlinedIcon fontSize="small" /> },
];

const SETTINGS_ROUTES = new Set(SETTINGS_NAV.map((item) => item.id));

export function CrmLayout({
  activeRoute,
  onNavigate,
  breadcrumbSection = 'Workspace',
  breadcrumbLabel,
  user = null,
  onLogout = null,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [bellAnchor, setBellAnchor] = useState(null);

  const { data: notifData } = useNotifications({ unread_only: 'true', limit: 5 });
  const markAllReadMutation = useMarkAllNotificationsRead();
  const unreadCount = notifData?.unread_count ?? 0;
  const recentUnread = notifData?.items || [];
  const inSettingsSection = SETTINGS_ROUTES.has(activeRoute);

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
            flexShrink: 0,
          }}
        >
          {!mini && (
            <Box
              onClick={() => {
                onNavigate('dashboard');
                setMobileOpen(false);
              }}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0, cursor: 'pointer' }}
            >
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

        {/* Flat Top-Level Navigation + Settings Section */}
        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            px: mini ? 1 : 1.5,
            py: 1.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
          }}
        >
          <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
            {PRIMARY_NAV.map((item) => {
              const active = activeRoute === item.id;
              return (
                <Tooltip key={item.id} title={mini ? item.label : ''} placement="right">
                  <ListItemButton
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    sx={{
                      borderRadius: 1.75,
                      py: 0.8,
                      px: mini ? 0 : 1.35,
                      justifyContent: mini ? 'center' : 'flex-start',
                      color: active ? '#FFFFFF' : '#94A3B8',
                      bgcolor: active ? 'rgba(79, 70, 229, 0.35)' : 'transparent',
                      borderLeft: !mini && active ? '3px solid #818CF8' : !mini ? '3px solid transparent' : 'none',
                      '&:hover': {
                        bgcolor: active ? 'rgba(79, 70, 229, 0.42)' : 'rgba(255,255,255,0.06)',
                        color: '#FFFFFF',
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: mini ? 0 : 30,
                        justifyContent: 'center',
                        color: active ? '#C7D2FE' : 'inherit',
                      }}
                    >
                      {item.id === 'notifications' && mini && unreadCount > 0 ? (
                        <Badge badgeContent={unreadCount} color="error" max={99}>
                          {item.icon}
                        </Badge>
                      ) : (
                        item.icon
                      )}
                    </ListItemIcon>
                    {!mini && (
                      <>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: active ? 600 : 500, noWrap: true }}
                        />
                        {item.id === 'notifications' && unreadCount > 0 && (
                          <Chip
                            size="small"
                            label={unreadCount}
                            sx={{
                              height: 18,
                              minWidth: 22,
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              bgcolor: '#EF4444',
                              color: '#FFFFFF',
                              '& .MuiChip-label': { px: 0.75 },
                            }}
                          />
                        )}
                      </>
                    )}
                  </ListItemButton>
                </Tooltip>
              );
            })}
          </List>

          <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', my: 0.25 }} />

          <Box>
            <Tooltip title={mini ? 'Settings' : ''} placement="right">
              <ListItemButton
                onClick={() => handleGroupToggle(isMobile, setSettingsOpen)}
                sx={{
                  borderRadius: 1.75,
                  py: 0.85,
                  px: mini ? 0 : 1.35,
                  justifyContent: mini ? 'center' : 'space-between',
                  color: '#FFFFFF',
                  bgcolor: inSettingsSection ? 'rgba(79, 70, 229, 0.28)' : 'rgba(255,255,255,0.04)',
                  border: inSettingsSection ? '1px solid rgba(129, 140, 248, 0.3)' : '1px solid transparent',
                  '&:hover': {
                    bgcolor: 'rgba(79, 70, 229, 0.38)',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <SettingsOutlinedIcon fontSize="small" sx={{ color: '#C7D2FE' }} />
                  {!mini && (
                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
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
                        px: 1.35,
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

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Tooltip title="Notifications">
                <IconButton
                  size="small"
                  onClick={(e) => setBellAnchor(e.currentTarget)}
                  aria-label="Open notifications"
                  sx={{ color: 'text.secondary' }}
                >
                  <Badge badgeContent={unreadCount} color="error" max={99}>
                    <NotificationsNoneOutlinedIcon fontSize="small" />
                  </Badge>
                </IconButton>
              </Tooltip>

              <Popover
                open={Boolean(bellAnchor)}
                anchorEl={bellAnchor}
                onClose={() => setBellAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                slotProps={{ paper: { sx: { width: 340, mt: 1, p: 1.5 } } }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    px: 0.5,
                    pb: 1,
                  }}
                >
                  <Typography fontWeight={700} fontSize="0.86rem">
                    Unread Alerts ({unreadCount})
                  </Typography>
                  {unreadCount > 0 && (
                    <Button
                      size="small"
                      disabled={markAllReadMutation.isPending}
                      onClick={() => markAllReadMutation.mutate({})}
                    >
                      Mark all read
                    </Button>
                  )}
                </Box>
                <Divider />
                {recentUnread.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2.5, textAlign: 'center' }}>
                    All caught up — no unread alerts.
                  </Typography>
                ) : (
                  <List dense disablePadding sx={{ my: 0.5 }}>
                    {recentUnread.map((alert) => (
                      <ListItemButton
                        key={alert.notification_id}
                        sx={{ borderRadius: 1.5, alignItems: 'flex-start', py: 0.85 }}
                        onClick={() => {
                          setBellAnchor(null);
                          onNavigate('notifications');
                        }}
                      >
                        <ListItemText
                          primary={alert.title}
                          secondary={alert.message}
                          primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: 600 }}
                          secondaryTypographyProps={{ fontSize: '0.73rem', noWrap: true }}
                        />
                      </ListItemButton>
                    ))}
                  </List>
                )}
                <Divider />
                <Button
                  fullWidth
                  size="small"
                  sx={{ mt: 1 }}
                  onClick={() => {
                    setBellAnchor(null);
                    onNavigate('notifications');
                  }}
                >
                  Open Notification Centre
                </Button>
              </Popover>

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
                  {user?.name || user?.email || 'NDE GST'}
                </Typography>
              </Box>

              {onLogout && (
                <Tooltip title={`Sign out (${user?.email || 'session'})`}>
                  <Button
                    size="small"
                    variant="outlined"
                    color="inherit"
                    startIcon={<LogoutOutlinedIcon fontSize="small" />}
                    onClick={onLogout}
                    sx={{ ml: 0.5, borderColor: 'divider', color: 'text.secondary', fontSize: '0.76rem' }}
                  >
                    Logout
                  </Button>
                </Tooltip>
              )}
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
              onClick={() => onNavigate(breadcrumbSection === 'Settings' ? 'gst-settings' : 'dashboard')}
            >
              {breadcrumbSection === 'Settings'
                ? <SettingsOutlinedIcon sx={{ mr: 0.5, fontSize: 14 }} />
                : <DashboardOutlinedIcon sx={{ mr: 0.5, fontSize: 14 }} />}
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
