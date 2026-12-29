import DashboardIcon from '@mui/icons-material/SpaOutlined';
import SelfImprovementIcon from '@mui/icons-material/SelfImprovementOutlined';
import MoodIcon from '@mui/icons-material/MoodOutlined';
import PeopleAltIcon from '@mui/icons-material/PeopleAltOutlined';
import GoalsIcon from '@mui/icons-material/TrackChangesOutlined';
import ForumIcon from '@mui/icons-material/ForumOutlined';
import ChatIcon from '@mui/icons-material/ChatBubbleOutline';
import AlarmIcon from '@mui/icons-material/AlarmOutlined';

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', Icon: DashboardIcon },
  { label: 'Exercises', path: '/exercises', Icon: SelfImprovementIcon },
  { label: 'Mood Tracker', path: '/mood', Icon: MoodIcon },
  { label: 'Goals', path: '/goals', Icon: GoalsIcon },
  { label: 'Community', path: '/community', Icon: ForumIcon },
  { label: 'Messages', path: '/messages', Icon: ChatIcon },
  { label: 'Peer Support', path: '/peer-support', Icon: PeopleAltIcon },
  { label: 'Reminders', path: '/reminders', Icon: AlarmIcon },
];
