import { UserRole } from '../common/enums/user-role.enum';

export interface JwtUser {
  userId: number;
  email: string;
  role: UserRole;
  siteId: number | null;
}