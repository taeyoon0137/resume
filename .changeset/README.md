# Changesets

릴리즈에 포함할 변경에는 다음 명령으로 changeset을 추가합니다.

```sh
yarn changeset
```

요약은 영어로 씁니다. changeset이 `develop`에 병합되면 Version workflow가 버전 PR을 엽니다. 이 PR을 병합하고 Release workflow를 실행하면 태그와 GitHub Release가 만들어집니다. npm에는 배포하지 않습니다.
