import { getPeople } from '../api/community';
import useApiResource from './useApiResource';

const select = (data) => data.people;

export default function useMoodPeople(mood) {
  return useApiResource(getPeople, select, 'Failed to find people.', { mood });
}
