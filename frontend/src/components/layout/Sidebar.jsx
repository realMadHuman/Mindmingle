import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Avatar, Badge, Box, Divider, List, ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';
import LogoutIcon from '@mui/icons-material/LogoutOutlined';
import Brand from '../common/Brand';
import { NAV_ITEMS } from '../../constants/navigation';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/format';

export const SIDEBAR_WIDTH = 248;

const Sidebar = ({ onNavigate, unreadMessages = 0 }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    onNavigate?.();
    navigate('/');
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 2, backgroundColor: '#FFFFFF' }}>
      <Box sx={{ px: 1, py: 1.5, mb: 1 }}>
        <Brand to="/dashboard" />
      </Box>

      <List component="nav" aria-label="Main navigation" sx={{ flexGrow: 1 }}>
        {NAV_ITEMS.map(({ label, path, Icon }) => (
          <ListItemButton
            key={path}
            component={NavLink}
            to={path}
            onClick={onNavigate}
            sx={{
              borderRadius: '12px',
              mb: 0.5,
              color: 'text.secondary',
              '&.active': { backgroundColor: 'rgba(167,196,160,0.3)', color: 'primary.dark', fontWeight: 700 },
              '&.active .MuiListItemIcon-root': { color: 'primary.dark' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
              <Badge color="error" badgeContent={path === '/messages' ? unreadMessages : 0}>
                <Icon />
              </Badge>
            </ListItemIcon>
            <ListItemText primary={label} primaryTypographyProps={{ fontWeight: 'inherit' }} />
          </ListItemButton>
        ))}
      </List>

      <Divider sx={{ my: 1 }} />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1, py: 1.5 }}>
        <Avatar sx={{ bgcolor: 'secondary.light', color: 'secondary.dark', width: 36, height: 36, fontSize: 14, fontWeight: 700 }}>
          {getInitials(user?.name)}
        </Avatar>
        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
          {user?.name || 'Friend'}
        </Typography>
      </Box>
      <ListItemButton onClick={handleLogout} sx={{ borderRadius: '12px', color: 'text.secondary' }}>
        <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
          <LogoutIcon />
        </ListItemIcon>
        <ListItemText primary="Log Out" />
      </ListItemButton>
    </Box>
  );
};

export default Sidebar;
