import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { databaseConfig, authConfig } from '@freelance-platform/shared-config';
import { DatabaseModule } from '../database/database.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { TaskCategoryModule } from './task-category/task-category.module';
import { TaskModule } from './task/task.module';
import { TaskApplicationModule } from './task-application/task-application.module';
import { SkillApiModule } from './skill-api/skill-api.module';
import { ReviewModule } from './review/review.module';
import { OrderModule } from './order/order.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, authConfig],
    }),
    DatabaseModule,
    UserModule,
    AuthModule,
    TaskCategoryModule,
    TaskModule,
    TaskApplicationModule,
    SkillApiModule,
    ReviewModule,
    OrderModule,
  ],
})
export class AppModule {}
