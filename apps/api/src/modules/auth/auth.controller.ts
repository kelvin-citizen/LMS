import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public, User } from '../../common/auth/current-user';
import { SESSION_COOKIE } from '../../common/auth/session.guard';
import { ZodPipe } from '../../common/zod.pipe';
import type { CurrentUser, ForgotPasswordBody, LoginBody, SetPasswordBody } from '../../types/auth';
import { forgotPasswordBody, loginBody, setPasswordBody } from './auth.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body(new ZodPipe(loginBody)) body: LoginBody, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(body.identifier, body.password, { ip: req.ip, userAgent: req.headers['user-agent'] });
    res.cookie(SESSION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      expires: result.expiresAt,
      path: '/',
    });
    // The token is also returned so the Next.js server can forward it as a Bearer header.
    return result;
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@User() user: CurrentUser, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(user);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  @Get('me')
  me(@User() user: CurrentUser) {
    return this.auth.me(user);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(202)
  async forgot(@Body(new ZodPipe(forgotPasswordBody)) body: ForgotPasswordBody) {
    await this.auth.forgotPassword(body.email);
    return { message: 'If that email has an account, a reset link is on its way.' };
  }

  @Public()
  @Post('set-password')
  @HttpCode(204)
  async setPassword(@Body(new ZodPipe(setPasswordBody)) body: SetPasswordBody) {
    await this.auth.setPassword(body.token, body.password);
  }
}
