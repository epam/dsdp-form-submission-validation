FROM node:24.22.3-alpine3.24@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5
ENV USER_UID=1001 \
    USER_NAME=form-submission-validation

RUN apk update && apk upgrade --no-cache libssl3 libcrypto3 musl musl-utils zlib && rm -rf /var/cache/apk/*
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
