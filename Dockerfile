FROM node:20-alpine
ENV USER_UID=1001 \
    USER_NAME=form-submission-validation

RUN apk update && apk upgrade zlib --no-cache && rm -rf /var/cache/apk/*
RUN npm install -g npm@latest

RUN addgroup --gid ${USER_UID} ${USER_NAME} \
     && adduser --disabled-password --uid ${USER_UID} --ingroup ${USER_NAME} ${USER_NAME}
COPY ./dist/ /app/dist/
COPY ./package.json ./package-lock.json ./tsconfig.json ./tsconfig.build.json /app/

WORKDIR /app/

RUN npm ci --omit=dev
USER form-submission-validation
CMD ["npm", "start"]

EXPOSE 8080
