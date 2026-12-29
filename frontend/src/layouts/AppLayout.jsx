import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Box, Container, Drawer, IconButton, Typography } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import Sidebar, { SIDEBAR_WIDTH } from '../components/layout/Sidebar';
import Brand from '../components/common/Brand';
import useUnreadCount from '../hooks/useUnreadCount';
import { connectSocket, disconnectSocket } from '../realtime/socket';

const drawerPaper = { width: SIDEBAR_WIDTH, borderRight: '1px solid', borderColor: 'divider' };

// Authenticated shell: persistent sidebar on desktop, drawer on mobile.
const AppLayout = () => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const { pathname } = useLocation();
  const unread = useUnreadCount(pathname);

  // One live connection while the user is inside the logged-in app.
  useEffect(() => {
    connectSocket();
    return disconnectSocket;
  }, []);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Box component="aside" sx={{ display: { xs: 'none', md: 'block' }, width: SIDEBAR_WIDTH, flexShrink: 0 }}>
        <Drawer variant="permanent" open PaperProps={{ sx: drawerPaper }}>
          <Sidebar unreadMessages={unread} />
        </Drawer>
      </Box>
      <Drawer
        variant="temporary"
        open={open}
        onClose={close}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', md: 'none' } }}
        PaperProps={{ sx: drawerPaper }}
      >
        <Sidebar onNavigate={close} unreadMessages={unread} />
      </Drawer>

      <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1, px: 1, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
          <IconButton aria-label="open navigation" onClick={() => setOpen(true)}>
            <MenuIcon />
          </IconButton>
          <Brand to="/dashboard" />
        </Box>
        <Box component="main" sx={{ flexGrow: 1, py: { xs: 3, md: 5 } }}>
          <Container maxWidth="lg">
            <Outlet />
          </Container>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', pb: 2, px: 2 }}>
          Not medical advice. In crisis? Call or text <strong>988</strong> (USA/Canada) or contact local emergency services.
        </Typography>
      </Box>
    </Box>
  );
};

export default AppLayout;
