export type UserRole = "passenger" | "driver";

export interface AuthUserDTO {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  driverId?: string;
}
