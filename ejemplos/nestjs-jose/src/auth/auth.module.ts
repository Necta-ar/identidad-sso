import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtVerifierService } from './jwt-verifier.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtVerifierService],
  exports: [JwtVerifierService], // el guard lo necesita
})
export class AuthModule {}
